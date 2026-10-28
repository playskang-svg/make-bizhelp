import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const origin = 'https://on.bizhelp.kr';

function environment(allow = true) {
  return {
    ANTHROPIC_API_KEY: 'test-key-never-deployed',
    CHAT_RATE_LIMITER: { limit: async () => ({ success: allow }) },
    ASSETS: { fetch: async () => new Response('<h1>page</h1>', { headers: { 'content-type': 'text/html' } }) },
  };
}

function request(body, headers = {}) {
  return new Request(`${origin}/api/chat`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.1', ...headers },
    body: JSON.stringify(body),
  });
}

test('static pages remain indexable and old paths redirect to canonical URLs', async () => {
  const env = environment();
  const page = await worker.fetch(new Request(`${origin}/`), env);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-robots-tag'), null);
  for (const [oldPath, newPath] of [['/automation.html', '/automation'], ['/privacy/', '/privacy']]) {
    const response = await worker.fetch(new Request(`${origin}${oldPath}`), env);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), `${origin}${newPath}`);
  }
  const tracked = await worker.fetch(new Request(`${origin}/automation.html?utm_source=partner`), env);
  assert.equal(tracked.headers.get('location'), `${origin}/automation?utm_source=partner`);
});

test('chat refuses unconfigured, cross-origin, malformed and oversized requests', async () => {
  assert.equal((await worker.fetch(request({ message: '안녕하세요' }), { ASSETS: environment().ASSETS })).status, 503);
  const env = environment();
  assert.equal((await worker.fetch(request({ message: '안녕하세요' }, { origin: 'https://evil.example' }), env)).status, 403);
  assert.equal((await worker.fetch(request({ message: '안녕하세요', history: [{ role: 'assistant', content: 'bad' }] }), env)).status, 400);
  assert.equal((await worker.fetch(request({ message: '가'.repeat(601) }), env)).status, 400);
  assert.equal((await worker.fetch(request({ message: '가'.repeat(12_001) }), env)).status, 413);
  assert.equal((await worker.fetch(request({ message: '안녕하세요' }), environment(false))).status, 429);
});

test('chat sends bounded business context to Anthropic and returns text without secrets', async () => {
  const upstream = mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(options.headers['x-api-key'], 'test-key-never-deployed');
    assert.equal(options.headers.authorization, undefined);
    const payload = JSON.parse(options.body);
    assert.match(payload.system, /비즈헬프 On/);
    assert.match(payload.system, /견적/);
    assert.match(payload.system, /자동 발송 가능 여부는 진단 후 판단/);
    assert.deepEqual(payload.messages, [{ role: 'user', content: '견적 업무를 자동화하고 싶습니다' }]);
    assert.ok(payload.max_tokens <= 480);
    return Response.json({ content: [{ type: 'text', text: '**현재 견적** 작성 흐름을 알려주세요.' }] });
  });
  try {
    const response = await worker.fetch(request({ message: '견적 업무를 자동화하고 싶습니다' }), environment());
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    assert.deepEqual(await response.json(), { answer: '현재 견적 작성 흐름을 알려주세요.' });
    assert.equal(upstream.mock.callCount(), 1);
  } finally {
    upstream.mock.restore();
  }
});

test('chat includes customer details in system prompt when provided', async () => {
  const customer = {
    name: '홍길동 대표',
    phone: '010-1234-5678',
    email: 'hong@example.com',
  };
  const upstream = mock.method(globalThis, 'fetch', async (url, options) => {
    const payload = JSON.parse(options.body);
    assert.match(payload.system, /현재 상담 고객 정보/);
    assert.match(payload.system, /홍길동 대표/);
    assert.match(payload.system, /010-1234-5678/);
    assert.match(payload.system, /hong@example.com/);
    return Response.json({ content: [{ type: 'text', text: '홍길동 대표님, 반갑습니다. 견적 자동화를 안내해 드리겠습니다.' }] });
  });
  try {
    const response = await worker.fetch(request({
      message: '견적 자동화 상담 부탁드립니다',
      customer,
    }), environment());
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.answer, '홍길동 대표님, 반갑습니다. 견적 자동화를 안내해 드리겠습니다.');
    assert.equal(upstream.mock.callCount(), 1);
  } finally {
    upstream.mock.restore();
  }
});

test('provider errors do not expose details to visitors', async () => {
  const upstream = mock.method(globalThis, 'fetch', async () => Response.json({ error: { message: 'internal detail' } }, { status: 401 }));
  try {
    const response = await worker.fetch(request({ message: '상담 절차는?' }), environment());
    assert.equal(response.status, 503);
    const body = await response.text();
    assert.doesNotMatch(body, /internal detail|test-key-never-deployed/);
  } finally {
    upstream.mock.restore();
  }
});

test('lead form stores valid requests and rejects bad ones; admin needs the password', async () => {
  const rows = [];
  const LEADS = {
    prepare: sql => ({
      bind: (...args) => ({ run: async () => { rows.push(args); } }),
      all: async () => ({ results: rows.map((r, i) => ({ id: i + 1, created_at: '2026-10-28 01:00:00', name: r[0], phone: r[1], email: r[2], message: r[3], page: r[4] })) }),
    }),
  };
  const env = { ...environment(), LEADS, ADMIN_PASSWORD: 'pw-test' };
  const lead = (body, h = {}) => worker.fetch(new Request(`${origin}/api/lead`, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...h }, body: JSON.stringify(body) }), env);
  assert.equal((await lead({ name: '홍길동', phone: '010-1234-5678', email: '', message: '<b>상담</b>', page: '/blog/' })).status, 200);
  assert.equal((await lead({ phone: '12' })).status, 400);
  assert.equal((await lead({ phone: '010-1234-5678', email: 'bad' })).status, 400);
  assert.equal((await lead({ phone: '010-1234-5678' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await lead({ phone: '010-1234-5678', website: 'spam' })).status, 200);
  assert.equal(rows.length, 1);

  const db = (path, init = {}) => worker.fetch(new Request(`https://db.bizhelp.kr${path}`, init), env);
  assert.doesNotMatch(await (await db('/')).text(), /010-1234-5678/);
  const bad = new FormData(); bad.set('password', 'nope');
  assert.equal((await db('/login', { method: 'POST', body: bad })).status, 401);
  const good = new FormData(); good.set('password', 'pw-test');
  const login = await db('/login', { method: 'POST', body: good });
  assert.equal(login.status, 303);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const list = await (await db('/', { headers: { cookie } })).text();
  assert.match(list, /010-1234-5678/);
  assert.match(list, /&lt;b&gt;상담/);
});
