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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
