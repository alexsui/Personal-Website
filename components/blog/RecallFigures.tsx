'use client';

import { useState, type ReactNode } from 'react';
import styles from './RecallFigures.module.css';

type Product = {
  name: string;
  shape: 'lantern' | 'tent' | 'mat';
  color: string;
};

const semanticProducts: Product[] = [
  { name: '磁吸露營燈', shape: 'lantern', color: 'clay' },
  { name: '吊掛露營燈', shape: 'lantern', color: 'sand' },
  { name: '桌上露營燈', shape: 'lantern', color: 'slate' },
];

const personalizedProducts: Product[] = [
  semanticProducts[0],
  { name: '雙人帳篷', shape: 'tent', color: 'moss' },
  { name: '輕量睡墊', shape: 'mat', color: 'rose' },
];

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

export function RecallCandidates() {
  const [personalized, setPersonalized] = useState(false);
  const products = personalized ? personalizedProducts : semanticProducts;

  return (
    <Figure title="同一個商品頁，候選會怎麼變？">
      <dl className={styles.context}>
        <div>
          <dt>當頁商品</dt>
          <dd>充電露營燈</dd>
        </div>
        <div>
          <dt>近期瀏覽</dt>
          <dd>帳篷、睡墊、露營燈</dd>
        </div>
      </dl>
      <CompareControls
        label="選擇候選的來源"
        choices={['只用語意召回', '加入 U2I 召回']}
        alternate={personalized}
        onChange={setPersonalized}
      />
      <ul className={styles.products} aria-label="候選商品" aria-live="polite">
        {products.map((product) => (
          <ProductCard key={product.name} product={product} />
        ))}
      </ul>
    </Figure>
  );
}

export function RecallTraining() {
  return (
    <Figure title="把最後一次互動留作預測目標">
      <div className={styles.training}>
        <div>
          <p className={styles.chartLabel}>歷史行為</p>
          <ol className={styles.sequence} aria-label="依時間排序的歷史行為">
            <li>帳篷</li>
            <li>睡墊</li>
            <li>露營燈</li>
          </ol>
        </div>
        <div className={styles.target}>
          <p className={styles.chartLabel}>正樣本</p>
          <p className={styles.targetItem}>折疊椅</p>
        </div>
      </div>
    </Figure>
  );
}

const calibration = [
  { source: '語意召回', predicted: 40, actual: 38 },
  { source: 'U2I tower', predicted: 40, actual: 26 },
];

export function RecallCalibration() {
  return (
    <Figure
      title="同樣的 pCTR，實際點了幾次？"
      caption="示意數據 · 每通道 1,000 次曝光 · 平均 pCTR 4%"
    >
      <div className={styles.chart}>
        {calibration.map(({ source, predicted, actual }) => (
          <div key={source} className={styles.chartRow}>
            <p className={styles.chartLabel}>{source}</p>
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
              實際 {actual} 次 ／ 預測 {predicted} 次
            </span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

const outcomes = [
  { label: '對照組', impressions: 400, clicks: 20, ctr: '5%' },
  { label: '實驗組', impressions: 800, clicks: 32, ctr: '4%' },
];

export function RecallOutcomes() {
  return (
    <Figure
      title="多了曝光，點擊還是可能增加"
      caption="示意數據 · 每組 100 人 · 每格 100 次曝光"
    >
      <table className={styles.outcomes}>
        <thead>
          <tr>
            <td />
            {outcomes.map(({ label }) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">曝光次數</th>
            {outcomes.map(({ label, impressions }) => (
              <td key={label}>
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
            {outcomes.map(({ label, ctr }) => (
              <td key={label}>{ctr}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">每人點擊</th>
            {outcomes.map(({ label, clicks }) => (
              <td key={label}>{(clicks / 100).toFixed(2)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </Figure>
  );
}
