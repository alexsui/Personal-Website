'use client';

import { useState, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/config';
import styles from './RecallFigures.module.css';

type Product = {
  name: string;
  shape: 'lantern' | 'tent' | 'mat';
  color: string;
};

const copy = {
  zh: {
    products: ['磁吸露營燈', '吊掛露營燈', '桌上露營燈', '雙人帳篷', '輕量睡墊'],
    candidatesTitle: '同一個商品頁，候選會怎麼變？',
    currentProduct: '當頁商品',
    currentProductValue: '充電露營燈',
    recentViews: '近期瀏覽',
    recentViewsValue: '帳篷、睡墊、露營燈',
    sourceGroup: '選擇候選的來源',
    sources: ['只用語意召回', '加入 U2I 召回'] as [string, string],
    candidates: '候選商品',
    trainingTitle: '把最後一次互動留作預測目標',
    history: '歷史行為',
    historyOrder: '依時間排序的歷史行為',
    historyItems: ['帳篷', '睡墊', '露營燈'],
    positive: '正樣本',
    target: '折疊椅',
    calibrationTitle: '同樣的 pCTR，實際點了幾次？',
    calibrationCaption: '示意數據 · 每通道 1,000 次曝光 · 平均 pCTR 4%',
    channels: { semantic: '語意召回', tower: 'U2I tower' },
    clicks: (actual: number, predicted: number) => `實際 ${actual} 次 ／ 預測 ${predicted} 次`,
    outcomesTitle: '多了曝光，點擊還是可能增加',
    outcomesCaption: '示意數據 · 每組 100 人 · 每格 100 次曝光',
    groups: { control: '對照組', treatment: '實驗組' },
    impressions: '曝光次數',
    clicksPerUser: '每人點擊',
  },
  en: {
    products: ['Magnetic camping lantern', 'Hanging camping lantern', 'Tabletop camping lantern', 'Two-person tent', 'Lightweight sleeping pad'],
    candidatesTitle: 'Same product page—how do the candidates change?',
    currentProduct: 'Current product',
    currentProductValue: 'Rechargeable camping lantern',
    recentViews: 'Recently viewed',
    recentViewsValue: 'Tent, sleeping pad, camping lantern',
    sourceGroup: 'Choose the candidate source',
    sources: ['Semantic retrieval only', 'Add U2I retrieval'] as [string, string],
    candidates: 'Candidate products',
    trainingTitle: 'Hold out the last interaction as the prediction target',
    history: 'Past behavior',
    historyOrder: 'Past behavior in time order',
    historyItems: ['Tent', 'Sleeping pad', 'Camping lantern'],
    positive: 'Positive sample',
    target: 'Folding chair',
    calibrationTitle: 'Same pCTR—how many actual clicks?',
    calibrationCaption: 'Illustrative data · 1,000 impressions per channel · average pCTR 4%',
    channels: { semantic: 'Semantic retrieval', tower: 'U2I tower' },
    clicks: (actual: number, predicted: number) => `${actual} actual / ${predicted} predicted`,
    outcomesTitle: 'More impressions can still mean more clicks',
    outcomesCaption: 'Illustrative data · 100 users per group · each tile is 100 impressions',
    groups: { control: 'Control', treatment: 'Treatment' },
    impressions: 'Impressions',
    clicksPerUser: 'Clicks per user',
  },
} satisfies Record<Locale, unknown>;

function productsFor(locale: Locale, personalized: boolean): Product[] {
  const [magnetic, hanging, tabletop, tent, mat] = copy[locale].products;
  return personalized
    ? [
        { name: magnetic, shape: 'lantern', color: 'clay' },
        { name: tent, shape: 'tent', color: 'moss' },
        { name: mat, shape: 'mat', color: 'rose' },
      ]
    : [
        { name: magnetic, shape: 'lantern', color: 'clay' },
        { name: hanging, shape: 'lantern', color: 'sand' },
        { name: tabletop, shape: 'lantern', color: 'slate' },
      ];
}

function Figure({
  title,
  caption,
  children,
}: {
  title: string;
  caption?: string;
  children: ReactNode;
}) {
  return (
    <figure aria-label={title} className={styles.figure}>
      {children}
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}

function CompareControls({
  label,
  choices,
  alternate,
  onChange,
}: {
  label: string;
  choices: [string, string];
  alternate: boolean;
  onChange: (alternate: boolean) => void;
}) {
  return (
    <div aria-label={label} role="group" className={styles.controls}>
      <button
        type="button"
        aria-pressed={!alternate}
        onClick={() => onChange(false)}
      >
        {choices[0]}
      </button>
      <button
        type="button"
        aria-pressed={alternate}
        onClick={() => onChange(true)}
      >
        {choices[1]}
      </button>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <li className={styles.product} data-color={product.color}>
      <div aria-hidden="true" className={styles.productImage}>
        <span className={styles[product.shape]} />
      </div>
      <span className={styles.productName}>{product.name}</span>
    </li>
  );
}

export function RecallCandidates({ locale }: { locale: Locale }) {
  const [personalized, setPersonalized] = useState(false);
  const products = productsFor(locale, personalized);
  const text = copy[locale];

  return (
    <Figure title={text.candidatesTitle}>
      <dl className={styles.context}>
        <div>
          <dt>{text.currentProduct}</dt>
          <dd>{text.currentProductValue}</dd>
        </div>
        <div>
          <dt>{text.recentViews}</dt>
          <dd>{text.recentViewsValue}</dd>
        </div>
      </dl>
      <CompareControls
        label={text.sourceGroup}
        choices={text.sources}
        alternate={personalized}
        onChange={setPersonalized}
      />
      <ul className={styles.products} aria-label={text.candidates} aria-live="polite">
        {products.map((product) => (
          <ProductCard key={product.name} product={product} />
        ))}
      </ul>
    </Figure>
  );
}

export function RecallTraining({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <Figure title={text.trainingTitle}>
      <div className={styles.training}>
        <div>
          <p className={styles.chartLabel}>{text.history}</p>
          <ol className={styles.sequence} aria-label={text.historyOrder}>
            {text.historyItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
        <div className={styles.target}>
          <p className={styles.chartLabel}>{text.positive}</p>
          <p className={styles.targetItem}>{text.target}</p>
        </div>
      </div>
    </Figure>
  );
}

const calibration = [
  { source: 'semantic', predicted: 40, actual: 38 },
  { source: 'tower', predicted: 40, actual: 26 },
] as const;

export function RecallCalibration({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <Figure
      title={text.calibrationTitle}
      caption={text.calibrationCaption}
    >
      <div className={styles.chart}>
        {calibration.map(({ source, predicted, actual }) => (
          <div key={source} className={styles.chartRow}>
            <p className={styles.chartLabel}>{text.channels[source]}</p>
            <div className={styles.bar}>
              <div
                className={styles.expected}
                style={{ width: `${predicted * 2}%` }}
              />
              <div
                className={styles.observed}
                style={{ width: `${actual * 2}%` }}
              />
            </div>
            <span className={styles.barLabel}>
              {text.clicks(actual, predicted)}
            </span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

const outcomes = [
  { group: 'control', impressions: 400, clicks: 20, ctr: '5%' },
  { group: 'treatment', impressions: 800, clicks: 32, ctr: '4%' },
] as const;

export function RecallOutcomes({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <Figure
      title={text.outcomesTitle}
      caption={text.outcomesCaption}
    >
      <table className={styles.outcomes}>
        <thead>
          <tr>
            <td />
            {outcomes.map(({ group }) => (
              <th key={group} scope="col">
                {text.groups[group]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{text.impressions}</th>
            {outcomes.map(({ group, impressions }) => (
              <td key={group}>
                <div className={styles.impressions} aria-hidden="true">
                  {Array.from({ length: 8 }, (_, index) => (
                    <span
                      key={index}
                      className={styles.tile}
                      data-filled={index < impressions / 100}
                    />
                  ))}
                </div>
                {impressions}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">CTR</th>
            {outcomes.map(({ group, ctr }) => (
              <td key={group}>{ctr}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">{text.clicksPerUser}</th>
            {outcomes.map(({ group, clicks }) => (
              <td key={group}>{(clicks / 100).toFixed(2)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </Figure>
  );
}
