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

async function chat(request, env, url) {
  if (!env.ANTHROPIC_API_KEY || !env.CHAT_RATE_LIMITER) {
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

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const { success } = await env.CHAT_RATE_LIMITER.limit({ key: `make-chat:${ip}` });
  if (!success) return json({ error: '잠시 후 다시 질문해 주세요. 바로 상담이 필요하면 무료 진단 신청을 이용해 주세요.' }, 429);

  const headers = {
    'x-api-key': env.ANTHROPIC_API_KEY,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  };
  if (env.ANTHROPIC_WORKSPACE_ID) headers['anthropic-workspace-id'] = env.ANTHROPIC_WORKSPACE_ID;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL || MODEL,
        max_tokens: 480,
        system: CHAT_SYSTEM_PROMPT,
        messages: [...history, { role: 'user', content: message }],
      }),
      signal: AbortSignal.timeout(22_000),
    });
    if (!response.ok) {
      console.error('Anthropic Messages API request failed', {
        status: response.status,
        requestId: response.headers.get('request-id'),
      });
      return json({ error: response.status === 429 || response.status >= 500
        ? '상담 요청이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.'
        : 'AI 상담 연결을 확인 중입니다. 무료 진단 신청을 이용해 주세요.' }, 503);
    }
    const result = await response.json();
    const answer = Array.isArray(result.content)
      ? result.content.filter(part => part?.type === 'text').map(part => part.text).join('\n')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/^\s*#{1,6}\s+/gm, '')
        .replace(/^\s*[-*]\s+/gm, '• ')
        .replace(/\n{3,}/g, '\n\n')
        .trim().slice(0, 2200)
      : '';
    if (!answer) return json({ error: '답변을 받지 못했습니다. 다시 질문해 주세요.' }, 503);
    return json({ answer });
  } catch (error) {
    console.error('Anthropic Messages API request failed before a response', {
      name: error?.name || 'UnknownError',
    });
    return json({ error: '연결이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.' }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat/status') {
      return request.method === 'GET'
        ? json({ available: Boolean(env.ANTHROPIC_API_KEY && env.CHAT_RATE_LIMITER) })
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
