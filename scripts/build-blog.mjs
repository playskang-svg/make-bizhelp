// blog/posts/*.json → public/blog/ (목록 + 글 페이지) 와 sitemap.xml 블로그 항목을 만든다.
//   node scripts/build-blog.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'blog');
const SITE = 'https://on.bizhelp.kr';
const DATE = process.env.BLOG_DATE || new Date().toISOString().slice(0, 10);
const V = '20261029d';

const SERVICES = {
  chatbot: ['24시간 자동 상담', '/?service=chatbot#apply'],
  logistics: ['물류 업무자동화', '/?service=logistics#apply'],
  field: ['설치·수리 자동화', '/?service=field-service#apply'],
  sales: ['영업·고객관리', '/?service=sales-crm#apply'],
  quote: ['견적·발주·정산', '/?service=quote#apply'],
  sites: ['검색 노출 사이트', '/?service=general#apply'],
  training: ['자동화 교육', '/?service=general#apply'],
  maintenance: ['월 유지관리', '/?service=maintenance#apply'],
  ai: ['AI 활용 정보', '/?service=general#apply'],
};
const CATS = ['사례', '노하우', '효과', 'AI정보'];
// 글별 공유 카드(scripts/build-og.mjs 생성). 없으면 공통 카드.
const OG = await fs.readFile(path.join(ROOT, 'blog', 'og.json'), 'utf8').then(JSON.parse, () => ({}));
const ogOf = (slug) => SITE + (OG[slug] || '/img/og-hook-v4.png');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function check(p) {
  const need = ['slug', 'cat', 'service', 'keyword', 'title', 'summary', 'stats', 'flow', 'compare', 'tips', 'body'];
  for (const k of need) if (!p[k]) throw new Error(`${p.slug || '?'}: ${k} 없음`);
  if (!/^[a-z0-9-]{3,60}$/.test(p.slug)) throw new Error(`${p.slug}: slug 형식`);
  if (!CATS.includes(p.cat)) throw new Error(`${p.slug}: cat ${p.cat}`);
  if (!SERVICES[p.service]) throw new Error(`${p.slug}: service ${p.service}`);
}

const head = (title, desc, url, extra = '', og = ogOf()) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="비즈헬프온">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css?v=20261029i">
<link rel="stylesheet" href="/blog.css?v=${V}">
${extra}</head>
<body class="blog">
<div class="ambient" aria-hidden="true"><i></i><i></i><i></i></div>
<a class="promo" href="/?service=landing#apply"><span class="promo-b">선착순</span><span class="promo-t">홈페이지·소개·랜딩페이지 <b>무료제작!</b></span><span class="promo-go" aria-hidden="true">신청하기 →</span></a>
<header class="top">
  <a class="logo" href="/" aria-label="비즈헬프온 홈">비즈헬프 <b>On</b><i class="logo-dot" aria-hidden="true"></i></a>
  <nav class="nav" id="main-nav" aria-label="메인 메뉴">
    <a href="/#fit" data-ico="user">누구에게 맞나</a>
    <a href="/#case" data-ico="layout">적용 사례</a>
    <a href="/#services" data-ico="box">서비스</a>
    <a href="/#process" data-ico="list">진행 과정</a>
    <a href="/automation" data-ico="sync">자동화 상세</a>
    <a href="/blog/" data-ico="doc" aria-current="page">블로그</a>
  </nav>
  <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="메뉴 열기"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt-label">메뉴</span></button>
  <a class="btn" href="/#apply" data-lead>지금 상담신청</a>
</header>
`;

const ICON = {
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5"/>',
  kakao: '<path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 6L6.5 20l3.6-2.3c.6.1 1.2.1 1.9.1 5 0 9-3.1 9-7S17 4 12 4z"/>',
  fb: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>',
  x: '<path d="M4 4l16 16M20 4L4 20"/>',
  naver: '<path d="M5 4h4.5l5 8V4H19v16h-4.5l-5-8v8H5z"/>',
  threads: '<path d="M16.5 11.5c-.3-2.6-2-4-4.4-4-2.6 0-4.1 1.8-4.1 4.5s1.6 4.5 4.3 4.5c1.9 0 3.4-1 3.4-2.7 0-1.6-1.3-2.5-3.1-2.5-1.5 0-2.5.8-2.5 1.9M12 21c-5 0-8-3.4-8-9s3-9 8-9c4 0 6.8 2.2 7.6 5.8"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const shareBar = where => `<div class="share" data-share aria-label="이 글 공유하기 (${where})">
  <span class="share-label">공유</span>
  <button type="button" data-s="native" title="공유하기">${svg('share')}<span class="sr">공유하기</span></button>
  <button type="button" data-s="kakao" title="카카오톡">${svg('kakao')}<span class="sr">카카오톡</span></button>
  <button type="button" data-s="facebook" title="페이스북">${svg('fb')}<span class="sr">페이스북</span></button>
  <button type="button" data-s="x" title="X">${svg('x')}<span class="sr">X</span></button>
  <button type="button" data-s="naver" title="네이버 블로그">${svg('naver')}<span class="sr">네이버 블로그</span></button>
  <button type="button" data-s="threads" title="스레드">${svg('threads')}<span class="sr">스레드</span></button>
  <button type="button" data-s="copy" title="링크 복사">${svg('link')}<span class="sr">링크 복사</span></button>
</div>`;

const leadDialog = `<dialog class="lead" id="lead-dialog" aria-labelledby="lead-title">
  <form class="lead-form" id="lead-form" novalidate>
    <div class="lead-head"><h2 id="lead-title">상담신청</h2><button type="button" class="lead-x" data-close aria-label="닫기">×</button></div>
    <p class="lead-sub">남겨 주시면 평일 오전 중 연락드립니다. 견적만 받아 보셔도 괜찮습니다.</p>
    <label>고객명<input name="name" autocomplete="name" maxlength="50" placeholder="홍길동"></label>
    <label>전화번호 <b>필수</b><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required placeholder="010-0000-0000"></label>
    <label>이메일 <span>선택</span><input name="email" type="email" autocomplete="email" maxlength="100" placeholder="name@company.com"></label>
    <label>문의내용<textarea name="message" rows="3" maxlength="1000" placeholder="예: 홈페이지에 야간 상담을 붙이고 싶어요"></textarea></label>
    <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="agree"><input type="checkbox" name="agree" required> <span>상담을 위한 개인정보 수집·이용에 동의합니다 (<a href="/privacy" target="_blank">보기</a>)</span></label>
    <p class="lead-msg" role="status" aria-live="polite"></p>
    <button class="btn lead-submit" type="submit">상담신청 보내기</button>
  </form>
</dialog>`;

const foot = `<footer class="blog-foot">
  <p><strong>비즈헬프온</strong> · 애드블스 · <a href="tel:010-5516-0301">010-5516-0301</a> · <a href="https://www.threads.com/@bizhelp.kr" target="_blank" rel="noopener">스레드</a> · <a href="https://www.instagram.com/bizhelp.kr/" target="_blank" rel="noopener">인스타그램</a> · <a href="/privacy">개인정보처리방침</a></p>
</footer>
${leadDialog}
<script src="/blog.js?v=${V}" defer></script>
</body>
</html>
`;

function postPage(p, related) {
  const url = `${SITE}/blog/${p.slug}/`;
  const [svcName] = SERVICES[p.service];
  const max = Math.max(1, ...(p.bars || []).flatMap(b => [b.before, b.after]));
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary, keywords: p.keyword, datePublished: dateOf(p), dateModified: dateOf(p), inLanguage: 'ko', mainEntityOfPage: url, image: ogOf(p.slug), author: { '@type': 'Organization', name: '비즈헬프온' }, publisher: { '@type': 'Organization', name: '애드블스', url: 'https://bizhelp.kr/' } };
  const faqLd = p.faq?.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }).replace(/</g, '\\u003c')}</script>\n` : '';
  return head(`${p.title} | 비즈헬프온 블로그`, p.summary, url, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n${faqLd}`, ogOf(p.slug)) + `
<main class="post" data-svc="${p.service}">
  <nav class="crumb" aria-label="위치"><a href="/blog/">블로그</a> › <a href="/blog/?c=${encodeURIComponent(p.cat)}">${p.cat}</a> › <span>${esc(svcName)}</span></nav>
  <p class="post-tags"><span class="tag tag-${CATS.indexOf(p.cat)}">${p.cat}</span><span class="tag">${esc(svcName)}</span></p>
  <h1>${esc(p.title)}</h1>
  <p class="post-meta"><time datetime="${dateOf(p)}">${dateOf(p).replace(/-/g, '.')}</time> · ${esc(p.keyword)}</p>
  ${shareBar('위')}

  <aside class="callout"><b>핵심 한 줄 요약</b><p>${esc(p.summary)}</p></aside>

  <section class="ig-stats" aria-label="주요 수치">
    ${p.stats.map((s, i) => `<div class="stat" style="--i:${i}"><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join('\n    ')}
  </section>
  ${p.cat === '사례' ? '<p class="note">업종별 적용 예시로 구성한 내용이며, 수치는 이해를 돕기 위한 예시입니다.</p>' : ''}

  <p class="lede">${esc(p.body[0])}</p>

  <h2>이렇게 바뀝니다</h2>
  <section class="ig-compare">
    <div class="col before"><h3>도입 전</h3><ul>${p.compare.before.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="arrow" aria-hidden="true">→</div>
    <div class="col after"><h3>도입 후</h3><ul>${p.compare.after.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </section>

  <h2>진행 흐름</h2>
  <ol class="ig-flow">
    ${p.flow.map((f, i) => `<li><span class="num">${i + 1}</span><span class="t">${esc(f)}</span></li>`).join('\n    ')}
  </ol>
  ${p.body[1] ? `<p>${esc(p.body[1])}</p>` : ''}

  ${p.bars?.length ? `<h2>숫자로 보는 변화</h2>
  <section class="ig-bars">
    <p class="legend"><i class="b"></i>도입 전 <i class="a"></i>도입 후</p>
    ${p.bars.map(b => `<div class="bar-row"><span class="bl">${esc(b.label)}</span>
      <div class="bars"><div class="b" style="--w:${(b.before / max * 100).toFixed(1)}%"><em>${b.before}${esc(b.unit || '')}</em></div><div class="a" style="--w:${(b.after / max * 100).toFixed(1)}%"><em>${b.after}${esc(b.unit || '')}</em></div></div></div>`).join('\n    ')}
  </section>` : ''}

  <h2>${p.cat === '노하우' ? '바로 써먹는 노하우' : p.cat === 'AI정보' ? '바로 따라 하는 방법' : '놓치기 쉬운 포인트'}</h2>
  <ul class="ig-tips">
    ${p.tips.map(t => `<li>${esc(t)}</li>`).join('\n    ')}
  </ul>
  ${p.body[2] ? `<p>${esc(p.body[2])}</p>` : ''}

  ${p.faq?.length ? `<h2>자주 묻는 질문</h2>
  <div class="faq">${p.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>` : ''}

  ${related.length ? `<h2>함께 보면 좋은 글</h2>
  <div class="related">${related.map(r => `<a class="rcard" href="/blog/${r.slug}/"><span class="tag tag-${CATS.indexOf(r.cat)}">${r.cat}</span><strong>${esc(r.title)}</strong><span class="rstat">${esc(r.stats[0].value)} <small>${esc(r.stats[0].label)}</small></span></a>`).join('')}</div>` : ''}

  ${shareBar('아래')}
  <section class="cta">
    <h2>우리 회사에도 적용할 수 있을까요?</h2>
    <p>업무 흐름을 듣고 맞는 자동화를 진단해 드립니다.</p>
    <button class="btn btn-lg" type="button" data-lead>상담신청</button>
  </section>
</main>
` + foot;
}

function indexPage(posts) {
  const url = `${SITE}/blog/`;
  const cards = posts.map(p => `<a class="card" href="/blog/${p.slug}/" data-c="${p.cat}" data-s="${p.service}">
    <span class="card-ig"><strong>${esc(p.stats[0].value)}</strong><small>${esc(p.stats[0].label)}</small></span>
    <span class="card-body"><span class="post-tags"><span class="tag tag-${CATS.indexOf(p.cat)}">${p.cat}</span><span class="tag">${esc(SERVICES[p.service][0])}</span></span>
    <strong class="card-t">${esc(p.title)}</strong><span class="card-s">${esc(p.summary)}</span></span>
  </a>`).join('\n  ');
  return head('비즈헬프온 블로그 | 업무자동화 사례·노하우·효과', '24시간 자동 상담, 물류·설치수리·영업·견적 업무자동화의 적용 사례와 노하우, 도입 효과를 인포그래픽으로 정리했습니다.', url) + `
<main class="blog-index">
  <h1>업무자동화 블로그</h1>
  <p class="lead-in">사례 · 노하우 · 효과를 한눈에 보이게 정리했습니다.</p>
  <div class="filters" role="group" aria-label="분류">
    <button type="button" data-f="c:" aria-pressed="true">전체 <small>${posts.length}</small></button>
    ${CATS.map(c => `<button type="button" data-f="c:${c}" aria-pressed="false">${c} <small>${posts.filter(p => p.cat === c).length}</small></button>`).join('\n    ')}
  </div>
  <div class="filters svc" role="group" aria-label="서비스">
    <button type="button" data-f="s:" aria-pressed="true">모든 서비스</button>
    ${Object.entries(SERVICES).filter(([k]) => posts.some(p => p.service === k)).map(([k, [n]]) => `<button type="button" data-f="s:${k}" aria-pressed="false">${n}</button>`).join('\n    ')}
  </div>
  <div class="cards" id="cards">
  ${cards}
  </div>
  <p class="empty" hidden>이 조건의 글이 아직 없습니다.</p>
  <section class="cta">
    <h2>읽다가 궁금한 점이 생기셨나요?</h2>
    <p>업무 흐름을 알려 주시면 맞는 자동화를 진단해 드립니다.</p>
    <button class="btn btn-lg" type="button" data-lead>상담신청</button>
  </section>
</main>
` + foot;
}

const files = (await fs.readdir(path.join(ROOT, 'blog', 'posts'))).filter(f => f.endsWith('.json')).sort();
const posts = (await Promise.all(files.map(async f => JSON.parse(await fs.readFile(path.join(ROOT, 'blog', 'posts', f), 'utf8'))))).flat();
posts.forEach(check);
const dup = posts.map(p => p.slug).filter((s, i, a) => a.indexOf(s) !== i);
if (dup.length) throw new Error(`slug 중복: ${dup.join(', ')}`);

// 기존 글 발행일 보존: 재생성 전에 이전 HTML의 datePublished 를 읽어 둔다(새 글만 DATE)
const KEEP = {};
for (const p of posts) {
  if (p.date) { KEEP[p.slug] = p.date; continue; }
  try { const old = await fs.readFile(path.join(OUT, p.slug, 'index.html'), 'utf8'); const m = old.match(/"datePublished":"(\d{4}-\d{2}-\d{2})"/); if (m) KEEP[p.slug] = m[1]; } catch {}
}
const dateOf = (p) => KEEP[p.slug] || DATE;

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'index.html'), indexPage(posts));
for (const [i, p] of posts.entries()) {
  const same = posts.filter(q => q.service === p.service && q !== p);
  const related = [0, 1, 2].map(k => same[(i + k * 5) % same.length]).filter((r, j, a) => r && a.indexOf(r) === j);
  await fs.mkdir(path.join(OUT, p.slug), { recursive: true });
  await fs.writeFile(path.join(OUT, p.slug, 'index.html'), postPage(p, related));
}

// sitemap: 블로그 항목만 갈아 끼운다
const smPath = path.join(ROOT, 'public', 'sitemap.xml');
let sm = await fs.readFile(smPath, 'utf8');
sm = sm.replace(/\s*<!-- blog -->[\s\S]*<!-- \/blog -->/, '');
const entries = [[`${SITE}/blog/`, DATE], ...posts.map(p => [`${SITE}/blog/${p.slug}/`, dateOf(p)])].map(([u, d]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod></url>`).join('\n');
sm = sm.replace('</urlset>', `  <!-- blog -->\n${entries}\n  <!-- /blog -->\n</urlset>`);
await fs.writeFile(smPath, sm);
console.log(`블로그 ${posts.length}개 생성 → public/blog/`);
