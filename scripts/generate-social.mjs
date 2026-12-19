// Run manually with SOCIAL_FONT_DIR pointing at the two open-source typefaces.
// Only the finished static files are deployed. No font or image work at request time.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { ImageResponse } from 'next/og.js';
import sharp from 'sharp';
import matter from 'gray-matter';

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

const articles = {
  ranking: {
    zh: 'content/posts/ctr-improvement-and-business-metrics.md',
    en: 'content/i18n/posts/2c34541c-03ca-40f4-a48a-1fc141af6ea7.en.md',
  },
  review: {
    zh: 'content/posts/building-product-hardest-part-is-not-tech.md',
    en: 'content/i18n/posts/aeaf1b78-2076-40b6-beee-7ab0fb800fa8.en.md',
  },
};

function card(kind, zh) {
  const home = kind === 'home';
  const ranking = kind === 'ranking';
  const name = zh ? '杜得人' : 'Samuel Toh';
  const label = home ? (zh ? '推薦系統與 AI Agent' : 'Recommendation systems & AI agents') : name;
  const title = home ? name : matter.read(articles[kind][zh ? 'zh' : 'en']).data.title;
  const lines = title.split(zh ? /(?<=，)/ : /(?<=[.”]) /);
  const note = home ? (zh ? '機器學習工程師' : 'Machine Learning Engineer')
    : ranking ? (zh ? 'CTR 相對提升 6.75%，平均每次點擊成本下降。' : 'CTR rose by 6.75% while the cost per click fell.')
    : (zh ? '有人需要逐段比對，有人只想先找出基本錯誤。' : 'Some wanted a detailed comparison. Others just wanted a quick check.');
  return row({
    width: '100%', height: '100%', padding: '60px 78px', background: '#f6f4ef', color: ink,
    flexDirection: 'column', fontFamily: 'Lora-Regular', justifyContent: 'space-between',
  },
    row({ justifyContent: 'space-between', alignItems: 'center', fontSize: 28, paddingBottom: 24, borderBottom: line },
      row({ fontFamily: sans, color: '#525e51' }, label), 'samueltoh.dev'),
    row({ alignItems: 'center', justifyContent: 'space-between', flexGrow: 1 },
      row({ flexDirection: 'column', fontSize: home ? 105 : zh ? 78 : ranking ? 48 : 60, lineHeight: 1.22, fontFamily: zh ? sans : 'Lora-Regular' },
        ...lines.map((s) => row({}, s)),
        row({ fontSize: home ? 41 : !zh && !ranking ? 29 : 34, lineHeight: 1.45, marginTop: 30, color: accent,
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
