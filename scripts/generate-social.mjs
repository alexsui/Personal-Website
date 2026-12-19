// Run manually with SOCIAL_FONT_DIR pointing at the two open-source typefaces.
// Only the finished static files are deployed. No font or image work at request time.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { ImageResponse } from 'next/og.js';
import sharp from 'sharp';

const fontDir = process.env.SOCIAL_FONT_DIR;
if (!fontDir) throw new Error('Set SOCIAL_FONT_DIR to the folder with Lora-Regular.ttf and NotoSansTC-Medium.ttf');
const fonts = await Promise.all(['Lora-Regular', 'NotoSansTC-Medium'].map(async (name) => ({
  name, data: await readFile(join(fontDir, name + '.ttf')), weight: 400, style: 'normal',
})));
const portrait = await sharp('public/images/profile.jpg').autoOrient()
  .resize(640, 640, { position: 'centre' }).jpeg({ quality: 91 }).toBuffer();

const output = 'public/images/social';
await mkdir(output, { recursive: true });
const accent = '#974529';
const ink = '#25221e';
const line = '2px solid #d2cbbf';
const sans = 'NotoSansTC-Medium';
const row = (style, ...children) => h('div', { style: { display: 'flex', ...style } }, ...children);

function card(kind, zh) {
  const home = kind === 'home';
  const ranking = kind === 'ranking';
  const name = zh ? '杜得人' : 'Samuel Toh';
  const label = home ? (zh ? '推薦系統與 AI Agent' : 'Recommendation systems & AI agents') : name;
  const title = home ? [name] : ranking
    ? zh ? ['CTR 提升之後，', '我才開始理解商業指標'] : ['It Took a CTR Lift for Me', 'to Understand Business Metrics']
    : zh ? ['搞清楚問題，', '比解決問題更難'] : ['Figuring Out the Problem', 'Is Harder Than Solving It'];
  const note = home ? (zh ? '機器學習工程師' : 'Machine Learning Engineer')
    : ranking ? (zh ? 'CTR 相對提升 6.75%，廣告花費卻持平。' : 'CTR rose by 6.75% while ad spend stayed flat.')
    : (zh ? '文件審閱的需求反覆了三週，我們漏問了什麼？' : 'Three weeks of changing requirements. What did we miss?');
  return row({
    width: '100%', height: '100%', padding: '60px 78px', background: '#f6f4ef', color: ink,
    flexDirection: 'column', fontFamily: 'Lora-Regular', justifyContent: 'space-between',
  },
    row({ justifyContent: 'space-between', alignItems: 'center', fontSize: 28, paddingBottom: 24, borderBottom: line },
      row({ fontFamily: sans, color: '#525e51' }, label), 'samueltoh.dev'),
    row({ alignItems: 'center', justifyContent: 'space-between', flexGrow: 1 },
      row({ flexDirection: 'column', fontSize: home ? 105 : zh ? 78 : 64, lineHeight: 1.22, fontFamily: zh ? sans : 'Lora-Regular' },
        ...title.map((s) => row({}, s)),
        row({ fontSize: home ? 41 : 34, lineHeight: 1.45, marginTop: 30, color: accent,
          paddingLeft: home ? 0 : 24, borderLeft: home ? 'none' : '4px solid ' + accent,
        }, note)),
      home && h('img', { src: 'data:image/jpeg;base64,' + portrait.toString('base64'),
        width: 330, height: 330, style: { borderRadius: 165 } })),
    row({ borderTop: line }));
}

for (const locale of ['zh', 'en']) {
  for (const kind of ['home', 'ranking', 'review']) {
    const response = new ImageResponse(card(kind, locale === 'zh'), { width: 1200, height: 627, fonts });
    await writeFile(join(output, kind + '-' + locale + '.png'), Buffer.from(await response.arrayBuffer()));
  }
}
