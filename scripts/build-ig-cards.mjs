// AI정보 글마다 인스타용 카드(1080x1350)를 만든다: public/img/ig/<slug>.png
// 처음 한 번: C:\Window_DEV\.claude\skills\snsogg 에서 npm install (렌더러·폰트 로더 재사용)
//   node scripts/build-ig-cards.mjs [slug ...]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const req = createRequire('C:/Window_DEV/.claude/skills/snsogg/package.json');
const { ImageResponse, GoogleFont } = await import(pathToFileURL(req.resolve('@cf-wasm/og/node')).href);

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'public/img/ig');
await fs.mkdir(outDir, { recursive: true });
const posts = (await Promise.all((await fs.readdir(path.join(root, 'blog/posts'))).filter(f => f.endsWith('.json')).map(async f => JSON.parse(await fs.readFile(path.join(root, 'blog/posts', f), 'utf8'))))).flat().filter(p => p.cat === 'AI정보');
const only = process.argv.slice(2);

const RED = '#d4283d';
const h = (type, style, children) => ({ type, props: { style, children } });
const card = p => h('div', { display: 'flex', flexDirection: 'column', width: 1080, height: 1350, padding: '96px 84px 80px', background: 'radial-gradient(circle at 20% 0%, #2a1218 0%, #0e0f13 60%)', fontFamily: 'Noto Sans KR', color: '#fff' }, [
  h('div', { display: 'flex', alignSelf: 'flex-start', padding: '10px 26px', borderRadius: 999, background: RED, fontSize: 32, fontWeight: 700 }, 'AI 활용 팁'),
  h('div', { display: 'flex', marginTop: 48, fontSize: 82, fontWeight: 700, lineHeight: 1.22, letterSpacing: -2 }, p.title),
  h('div', { display: 'flex', flexDirection: 'column', marginTop: 64, gap: 22 }, p.tips.map((t, i) => h('div', { display: 'flex', alignItems: 'center', gap: 24, padding: '26px 30px', borderRadius: 24, background: 'rgba(255,255,255,.08)', border: '2px solid rgba(255,255,255,.14)', fontSize: 40, fontWeight: 700, lineHeight: 1.35 }, [
    h('div', { display: 'flex', flex: 'none', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, borderRadius: 32, background: RED, fontSize: 36 }, String(i + 1)),
    h('div', { display: 'flex' }, t),
  ]))),
  h('div', { display: 'flex', marginTop: 'auto', justifyContent: 'space-between', fontSize: 30, color: '#9aa0ad', fontWeight: 400 }, [h('div', { display: 'flex' }, '저장해 두고 써먹으세요'), h('div', { display: 'flex' }, 'on.bizhelp.kr')]),
]);

const textOf = n => typeof n === 'string' ? n : [].concat(n.props.children ?? []).map(textOf).join('');
for (const p of posts) {
  if (only.length && !only.includes(p.slug)) continue;
  const tree = card(p);
  const text = textOf(tree) + '0123456789저장해두고써먹으세요on.bizhelp.kr';
  const res = await ImageResponse.async(tree, { width: 1080, height: 1350, fonts: [400, 700].map(w => new GoogleFont('Noto Sans KR', { name: 'Noto Sans KR', weight: w, text })) });
  await fs.writeFile(path.join(outDir, `${p.slug}.png`), Buffer.from(await res.arrayBuffer()));
  console.log('card', p.slug);
}
