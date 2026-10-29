// 블로그 글마다 SNS 공유용 OG 카드(1200×630)를 만든다 → public/img/og/<slug>-<hash>.png + blog/og.json
// 렌더러는 snsogg 스킬(C:\Window_DEV\.claude\skills\snsogg)이라 로컬에서만 돈다. build-blog.mjs보다 먼저 실행.
//   node scripts/build-og.mjs
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { renderCard } = await import(pathToFileURL('C:/Window_DEV/.claude/skills/snsogg/render.mjs').href);


const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'img', 'og');
await fs.mkdir(OUT, { recursive: true });

const files = (await fs.readdir(path.join(ROOT, 'blog', 'posts'))).filter((f) => f.endsWith('.json')).sort();
const posts = (await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(ROOT, 'blog', 'posts', f), 'utf8'))))).flat();

// 브랜드 이름은 넣지 않는다(광고처럼 보임). hook이 없으면 summary.
const THEME = { accent: '#ff9aa2', cta: 'linear-gradient(135deg, #b11226, #e0414f)', sub: '#f1dfe1' };
const manifest = {};
for (const p of posts) {
  const card = {
    layout: 'article',
    badge: p.cat === '사례' ? '적용 예시' : p.cat,
    title: p.title,
    hook: p.hook || p.summary,
    footerText: 'on.bizhelp.kr · 사장님 업무자동화',
    cta: '자세히 보기 →',
    theme: THEME,
    // 구글 폰트 서브셋은 가끔 굵기가 섞여 그려져 로컬 TTF로 고정
    fontFiles: { 400: 'C:/Windows/Fonts/malgun.ttf', 700: 'C:/Windows/Fonts/malgunbd.ttf' },
  };
  const file = `${p.slug}-${createHash('sha1').update(JSON.stringify(card)).digest('hex').slice(0, 10)}.png`;
  if (!existsSync(path.join(OUT, file))) {
    await fs.writeFile(path.join(OUT, file), await renderCard(card));
    console.log('생성:', file);
  }
  manifest[p.slug] = `/img/og/${file}`;
}

const keep = new Set(Object.values(manifest).map((p) => path.basename(p)));
for (const f of await fs.readdir(OUT)) if (!keep.has(f)) await fs.rm(path.join(OUT, f));
await fs.writeFile(path.join(ROOT, 'blog', 'og.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`OG 카드 ${posts.length}장 → public/img/og/`);
