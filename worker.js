import { CHAT_SYSTEM_PROMPT } from './chat/scripts.js';

const MODEL = 'claude-haiku-4-5-20251001';
const MAX_BODY_BYTES = 12_000;
const MAX_MESSAGE_LENGTH = 600;
const MAX_HISTORY = 6;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
    },
  });
}

function cleanMarkdown(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 2200);
}

async function readSmallBody(request) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function validHistory(history) {
  if (!Array.isArray(history) || history.length > MAX_HISTORY || history.length % 2 !== 0) return false;
  return history.every((item, index) =>
    item && item.role === (index % 2 === 0 ? 'user' : 'assistant') &&
    typeof item.content === 'string' && item.content.trim().length > 0 &&
    item.content.length <= (item.role === 'user' ? MAX_MESSAGE_LENGTH : 1800)
  );
}

function parseCustomer(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 50) : '';
  const phone = typeof raw.phone === 'string' ? raw.phone.trim().slice(0, 30) : '';
  const email = typeof raw.email === 'string' ? raw.email.trim().slice(0, 100) : '';
  if (!name && !phone && !email) return null;
  return { name, phone, email };
}

function buildSystemPrompt(customer) {
  if (!customer?.name) return CHAT_SYSTEM_PROMPT;
  return `${CHAT_SYSTEM_PROMPT}

[현재 상담 고객 정보]
- 고객/담당자명: ${customer.name}
- 연락처: ${customer.phone || '미기재'}
- 이메일: ${customer.email || '미기재'}
지침: 고객님의 성함('${customer.name}님' 또는 '대표님')을 자연스럽게 부르며 친절하고 신뢰감 있게 응대하세요. 고객이 남기신 연락처와 이메일로 추후 맞춤 자동화 진단 및 담당자 배치가 연계될 수 있음을 안내하세요.`;
}

async function fallbackWorkersAI(env, history, message, systemPrompt) {
  if (!env?.AI) return null;
  try {
    const aiMessages = [
      { role: 'system', content: systemPrompt },
      ...history.map(item => ({ role: item.role, content: item.content.trim() })),
      { role: 'user', content: message },
    ];
    const res = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: aiMessages,
      max_tokens: 480,
    });
    const reply = cleanMarkdown(res?.response || '');
    return reply || null;
  } catch (err) {
    console.error('Workers AI fallback failed', err);
    return null;
  }
}

async function chat(request, env, url) {
  if (!env.ANTHROPIC_API_KEY && !env.AI) {
    return json({ error: 'AI 상담 연결을 준비 중입니다. 무료 진단 신청을 이용해 주세요.' }, 503);
  }
  if (request.headers.get('origin') !== url.origin) return json({ error: '허용되지 않은 요청입니다.' }, 403);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return json({ error: '요청 형식을 확인해 주세요.' }, 415);
  }
  const raw = await readSmallBody(request);
  if (raw === null) return json({ error: '문의가 너무 깁니다. 짧게 나누어 보내 주세요.' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: '요청 형식을 확인해 주세요.' }, 400); }
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const history = body?.history ?? [];
  if (!message || message.length > MAX_MESSAGE_LENGTH || !validHistory(history)) {
    return json({ error: '문의 내용을 600자 이내로 입력해 주세요.' }, 400);
  }

  const customer = parseCustomer(body?.customer);

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.CHAT_RATE_LIMITER) {
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: `make-chat:${ip}` });
    if (!success) return json({ error: '잠시 후 다시 질문해 주세요. 바로 상담이 필요하면 무료 진단 신청을 이용해 주세요.' }, 429);
  }

  if (customer) {
    console.log('[CHAT_LEAD]', JSON.stringify({
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      ip,
      timestamp: new Date().toISOString(),
    }));
  }

  const systemPrompt = buildSystemPrompt(customer);

  if (env.ANTHROPIC_API_KEY) {
    const headers = {
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    };
    if (env.ANTHROPIC_WORKSPACE_ID) headers['anthropic-workspace-id'] = env.ANTHROPIC_WORKSPACE_ID;

    try {
      async function callClaude(attempt = 1) {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: env.ANTHROPIC_MODEL || MODEL,
            max_tokens: 480,
            system: systemPrompt,
            messages: [...history, { role: 'user', content: message }],
          }),
          signal: AbortSignal.timeout(22_000),
        });
        if (!res.ok && attempt < 2 && (res.status === 403 || res.status >= 500)) {
          return callClaude(attempt + 1);
        }
        return res;
      }

      const response = await callClaude();
      if (response.ok) {
        const result = await response.json();
        const rawAnswer = Array.isArray(result.content)
          ? result.content.filter(part => part?.type === 'text').map(part => part.text).join('\n')
          : '';
        const answer = cleanMarkdown(rawAnswer);
        if (answer) {
          console.log('[CONVERSATION_RECORD]', JSON.stringify({
            customer,
            question: message,
            answer,
            timestamp: new Date().toISOString(),
          }));
          return json({ answer });
        }
      } else {
        console.error('Claude API failed status:', response.status);
      }
    } catch (err) {
      console.error('Claude API call error:', err);
    }
  }

  // Anthropic API 장애 또는 차단 시 Workers AI로 무중단 페일오버
  const fallbackReply = await fallbackWorkersAI(env, history, message, systemPrompt);
  if (fallbackReply) {
    console.log('[CONVERSATION_RECORD]', JSON.stringify({
      customer,
      question: message,
      answer: fallbackReply,
      source: 'workers-ai-fallback',
      timestamp: new Date().toISOString(),
    }));
    return json({ answer: fallbackReply });
  }

  return json({ error: 'AI 상담 연결을 확인 중입니다. 무료 진단 신청을 이용해 주세요.' }, 503);
}

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

async function lead(request, env, url) {
  if (!env.LEADS) return json({ error: '접수 저장소를 준비 중입니다. 전화로 문의해 주세요.' }, 503);
  if (request.headers.get('origin') !== url.origin) return json({ error: '허용되지 않은 요청입니다.' }, 403);
  const raw = await readSmallBody(request);
  if (raw === null) return json({ error: '문의 내용이 너무 깁니다.' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: '요청 형식을 확인해 주세요.' }, 400); }
  if (body?.website) return json({ ok: true }); // 봇용 숨김 칸
  const phone = clip(body?.phone, 30);
  if (!/^[0-9+\-\s()]{9,20}$/.test(phone) || phone.replace(/\D/g, '').length < 9) {
    return json({ error: '전화번호를 정확히 입력해 주세요.' }, 400);
  }
  const email = clip(body?.email, 100);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: '이메일 형식을 확인해 주세요.' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.CHAT_RATE_LIMITER) {
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: `lead:${ip}` });
    if (!success) return json({ error: '잠시 후 다시 시도해 주세요.' }, 429);
  }
  await env.LEADS.prepare('INSERT INTO leads (name, phone, email, message, page) VALUES (?, ?, ?, ?, ?)')
    .bind(clip(body?.name, 50), phone, email, clip(body?.message, 1000), clip(body?.page, 200)).run();
  return json({ ok: true });
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function adminToken(env) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`bizhelp-db:${env.ADMIN_PASSWORD}`));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function adminPage(title, inner, status = 200) {
  return new Response(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;font-family:system-ui,'Malgun Gothic',sans-serif;background:#f6f6f4;color:#111}main{max-width:1100px;margin:0 auto;padding:24px 16px}h1{font-size:22px;margin:0 0 16px}form.login{max-width:320px;margin:15vh auto;background:#fff;padding:28px;border-radius:16px;display:grid;gap:12px}input,button{font:inherit;padding:12px;border-radius:10px;border:1px solid #ccc}button{background:#b11226;color:#fff;border:0;cursor:pointer}.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.bar a{color:#b11226}table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}th,td{padding:10px 12px;border-bottom:1px solid #eee;text-align:left;vertical-align:top;font-size:15px}th{background:#111;color:#fff;font-weight:600;white-space:nowrap}td.msg{white-space:pre-wrap;max-width:380px}td.n{white-space:nowrap;color:#666}.wrap{overflow-x:auto}.err{color:#b11226}</style></head><body>${inner}</body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' } });
}

const loginForm = err => adminPage('접수 현황 로그인', `<form class="login" method="post" action="/login"><h1>접수 현황</h1>${err ? '<p class="err">비밀번호가 맞지 않습니다.</p>' : ''}<input type="password" name="password" placeholder="비밀번호" autofocus required><button>들어가기</button></form>`, err ? 401 : 200);

async function admin(request, env, url) {
  if (!env.ADMIN_PASSWORD || !env.LEADS) return adminPage('준비 중', '<main><p>관리 설정을 준비 중입니다.</p></main>', 503);
  const token = await adminToken(env);
  if (url.pathname === '/login' && request.method === 'POST') {
    const form = await request.formData();
    if (form.get('password') !== env.ADMIN_PASSWORD) return loginForm(true);
    return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `dbs=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000` } });
  }
  if (url.pathname === '/logout') {
    return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': 'dbs=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' } });
  }
  const cookie = request.headers.get('cookie') || '';
  if (!cookie.split(/;\s*/).includes(`dbs=${token}`)) return loginForm(false);
  // shortcut: 최근 1000건만 표시, 더 쌓이면 페이지 나누기 추가
  const { results } = await env.LEADS.prepare('SELECT * FROM leads ORDER BY id DESC LIMIT 1000').all();
  const rows = results.map(r => `<tr><td class="n">${r.id}</td><td class="n">${esc(new Date(r.created_at.replace(' ', 'T') + 'Z').toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }))}</td><td>${esc(r.name)}</td><td class="n"><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></td><td>${esc(r.email)}</td><td class="msg">${esc(r.message)}</td><td class="n">${esc(r.page)}</td></tr>`).join('');
  return adminPage('상담 접수 현황', `<main><div class="bar"><h1>상담 접수 현황 · ${results.length}건</h1><a href="/logout">로그아웃</a></div><div class="wrap"><table><thead><tr><th>번호</th><th>접수 시각</th><th>고객명</th><th>전화번호</th><th>이메일</th><th>문의 내용</th><th>접수 페이지</th></tr></thead><tbody>${rows || '<tr><td colspan="7">아직 접수된 상담이 없습니다.</td></tr>'}</tbody></table></div></main>`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'db.bizhelp.kr') return admin(request, env, url);
    if (url.pathname === '/api/lead') {
      return request.method === 'POST'
        ? lead(request, env, url)
        : json({ error: '허용되지 않은 요청입니다.' }, 405);
    }
    if (url.hostname === 'make.bizhelp.kr') {
      url.hostname = 'on.bizhelp.kr';
      return Response.redirect(url, 308);
    }
    if (url.pathname === '/api/chat/status') {
      return request.method === 'GET'
        ? json({ available: Boolean((env.ANTHROPIC_API_KEY || env.AI) && env.CHAT_RATE_LIMITER) })
        : json({ error: '허용되지 않은 요청입니다.' }, 405);
    }
    if (url.pathname === '/api/chat') {
      return request.method === 'POST'
        ? chat(request, env, url)
        : json({ error: '허용되지 않은 요청입니다.' }, 405);
    }
    if (url.pathname === '/automation.html' || url.pathname === '/automation/' || url.pathname === '/privacy.html' || url.pathname === '/privacy/') {
      const canonical = new URL(url.pathname.startsWith('/automation') ? '/automation' : '/privacy', url);
      canonical.search = url.search;
      return Response.redirect(canonical, 308);
    }
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('x-content-type-options', 'nosniff');
    headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
