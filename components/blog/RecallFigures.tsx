'use client';

import { useState, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/config';
import FigureNote from './FigureNote';
import styles from './RecallFigures.module.css';

const copy = {
  zh: {
    example: '示意情境',
    candidates: '同一盞露營燈，還能推薦什麼？',
    context: '目前在看充電露營燈，最近也看過帳篷和睡墊。',
    options: ['只用語意召回', '加入 U2I 召回'],
    source: '選擇候選來源',
    lamps: ['磁吸露營燈', '吊掛露營燈', '桌上露營燈'],
    gear: ['磁吸露營燈', '雙人帳篷', '輕量睡墊'],
    observations: [
      '光看當頁商品，我找到的都是其他露營燈。換個人來看，候選也差不多。',
      '納入近期的瀏覽紀錄後，帳篷和睡墊也成了候選商品。接下來，排序模型才會決定要顯示哪些商品。',
    ],
    training: '如果要預測下一次互動，模型可以看到哪些紀錄？',
    history: '歷史行為',
    sequence: ['帳篷', '睡墊', '露營燈'],
    target: '正樣本',
    chair: '折疊椅',
    trainingNote: '我把最後一次互動留作答案。訓練這筆樣本時，瀏覽紀錄只取到露營燈。',
    calibration: '預測 40 次點擊，實際有幾次？',
    sample: '示意數據 · 各 1,000 次曝光，平均 pCTR 4%',
    predicted: '預測 40',
    semantic: '語意召回',
    actual: '實際點擊次數',
    gap: (n: number) => '少了 ' + n + ' 次',
    calibrationNote: '我接著比較兩個召回管道選出的商品。商品類別和價差能解釋部分落差，因果關係還需要驗證。',
    outcomes: '點擊率下降，每人點擊數怎麼反而增加了？',
    groups: '示意數據 · 每組 100 人',
    control: '對照組',
    treatment: '實驗組',
    impression: '曝光次數 × CTR',
    clicks: '點擊次數',
    perUser: '每人點擊數',
    outcomesNote: '我把曝光次數也納入比較。這個例子中，曝光次數增加一倍，即使點擊率從 5% 降到 4%，總點擊次數仍多了 12 次。',
  },
  en: {
    example: 'Illustrative example',
    candidates: 'Same camping lantern. What else might this shopper need?',
    context: 'Viewing a rechargeable lantern after browsing tents and sleeping pads.',
    options: ['Semantic retrieval only', 'Add U2I retrieval'],
    source: 'Choose the retrieval source',
    lamps: ['Magnetic lantern', 'Hanging lantern', 'Tabletop lantern'],
    gear: ['Magnetic lantern', 'Two-person tent', 'Sleeping pad'],
    observations: [
      'Using the current product alone, all I found were other lanterns. Another shopper would see much the same selection.',
      'With recent views included, a tent and sleeping pad also made the shortlist. The ranking model still has to decide what to show.',
    ],
    training: 'Which events can the model see when predicting the next one?',
    history: 'Past behavior',
    sequence: ['Tent', 'Sleeping pad', 'Camping lantern'],
    target: 'Positive sample',
    chair: 'Folding chair',
    trainingNote: 'I held out the last interaction as the answer. For this training example, the history stops at the lantern.',
    calibration: 'The model predicted 40 clicks. How many did each channel get?',
    sample: 'Illustrative data · 1,000 impressions per channel · Average pCTR 4%',
    predicted: 'Predicted 40',
    semantic: 'Semantic',
    actual: 'Actual clicks',
    gap: (n: number) => n + ' short',
    calibrationNote: 'I checked which products the two channels brought in. Category and price differences explained part of the gap. I still need to test whether they caused it.',
    outcomes: 'How did clicks per user rise as CTR fell?',
    groups: 'Illustrative data · 100 users per group',
    control: 'Control',
    treatment: 'Treatment',
    impression: 'Impressions × CTR',
    clicks: 'Clicks',
    perUser: 'Clicks per user',
    outcomesNote: 'I looked at impressions too. In this example they doubled, so even with CTR falling from 5% to 4%, the group got 12 more clicks.',
  },
};

function Figure({ title, caption, note, children }: {
  title: string; caption: string; note: string; children: ReactNode;
}) {
  return (
    <figure className="editorial-figure" aria-label={title}>
      <p className="figure-title">{title}</p>
      <p className="figure-source">{caption}</p>
      {children}
      <FigureNote>{note}</FigureNote>
    </figure>
  );
}

export function RecallCandidates({ locale }: { locale: Locale }) {
  const [personalized, setPersonalized] = useState(false);
  const t = copy[locale];
  const products = personalized ? t.gear : t.lamps;
  return (
    <Figure title={t.candidates} caption={t.example + ' · ' + t.context} note={t.observations[Number(personalized)]}>
      <div role="group" aria-label={t.source} className={styles.options}>
        {t.options.map((label, i) => (
          <button key={label} type="button" aria-pressed={personalized === Boolean(i)}
            onClick={() => setPersonalized(Boolean(i))}>{label}</button>
        ))}
      </div>
      <ol aria-live="polite" aria-atomic="true" className={styles.candidates}>
        {products.map((name, i) => (
          <li key={name} className={name !== t.lamps[i] ? styles.changed : undefined}>
            <span aria-hidden="true">0{i + 1}</span>{name}
          </li>
        ))}
      </ol>
    </Figure>
  );
}

export function RecallTraining({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <Figure title={t.training} caption={t.example} note={t.trainingNote}>
      <div className={styles.training}>
        <div>
          <p>{t.history}</p>
          <ol className={styles.sequence} aria-label={t.history}>
            {t.sequence.map((name) => <li key={name}>{name}</li>)}
          </ol>
        </div>
        <div className={styles.target}>
          <p>{t.target}</p>
          <strong>{t.chair}</strong>
        </div>
      </div>
    </Figure>
  );
}

export function RecallCalibration({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const predicted = 40;
  const rows = [{ label: t.semantic, actual: 38 }, { label: 'U2I tower', actual: 26 }];
  return (
    <Figure title={t.calibration} caption={t.sample} note={t.calibrationNote}>
      <div className={styles.chart}>
        <span className={styles.expected}>{t.predicted}</span>
        {rows.map(({ label, actual }) => (
          <div key={label} className={styles.row}>
            <span className={styles.channel}>{label}</span>
            <div className={styles.track}>
              <div className={styles.gap} style={{ marginInlineStart: `${actual / predicted * 100}%` }}>
                <span className={styles.point}><span className="sr-only">{t.actual} </span>{actual}</span>
                {actual === 26 && <span className={styles.bracket}>{t.gap(predicted - actual)}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Figure>
  );
}

export function RecallOutcomes({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <Figure title={t.outcomes} caption={t.groups} note={t.outcomesNote}>
      <table className={styles.outcomes}>
        <thead>
          <tr><td /><th scope="col">{t.impression}</th><th scope="col">{t.clicks}</th><th scope="col">{t.perUser}</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">{t.control}</th><td>400 × 5%</td><td>20</td><td>0.20</td></tr>
          <tr><th scope="row">{t.treatment}</th><td>800 × 4%</td><td>32</td><td className={styles.changed}>0.32</td></tr>
        </tbody>
      </table>
    </Figure>
  );
}
