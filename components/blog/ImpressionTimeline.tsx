'use client';

import { useId, useState, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/config';
import FigureNote from './FigureNote';
import ProductVisit, { type VisitStep } from './ProductVisit';
import styles from './ImpressionTimeline.module.css';

const copy: Record<Locale, {
  title: string;
  events: [string, string, string];
  cutoffGroup: string;
  marker: string;
  order: string;
  score: ReactNode;
  exposure: ReactNode;
}> = {
  zh: {
    title: '同一張明信片曝光兩次，模型評分幾次？',
    events: ['模型評分', '點進商品 A', '再次曝光'],
    cutoffGroup: '特徵截止點',
    marker: '截止點',
    order: '事件順序',
    score: <>模型只評分一次，當時使用者還沒點進 A。訓練這筆樣本時，應<strong>排除這次瀏覽</strong>。</>,
    exposure: <>以再次曝光為截止點，樣本就會<strong>納入評分之後的瀏覽紀錄</strong>，造成資料洩漏。</>,
  },
  en: {
    title: 'The same postcard appeared twice. How often did the model score it?',
    events: ['Model scores', 'Opens product A', 'Shown again'],
    cutoffGroup: 'Feature cutoff',
    marker: 'Cutoff',
    order: 'Order of events',
    score: <>The model scores the list once, before the user opens A. This training sample should <strong>exclude that view</strong>.</>,
    exposure: <>With the repeat impression as the cutoff, the sample <strong>includes a view that happened after scoring</strong>, causing data leakage.</>,
  },
};

const cutoffs = ['score', null, 'exposure'] as const;

export default function ImpressionTimeline({ anchor, locale }: { anchor: boolean; locale: Locale }) {
  const group = useId();
  const [cutoff, setCutoff] = useState<'score' | 'exposure'>('score');
  const [visitStep, setVisitStep] = useState<VisitStep>(0);
  const text = copy[locale];

  return (
    <figure id={anchor ? 'impression-timeline' : undefined} className={`editorial-figure ${styles.figure}`} data-cutoff={cutoff} aria-label={text.title}>
      <p className="figure-title mb-5">{text.title}</p>
      <ProductVisit step={visitStep} onStep={setVisitStep} locale={locale} />
      <fieldset aria-label={text.cutoffGroup}>
        <div className={styles.plot}>
          <div className={styles.track} aria-hidden="true">
            <span className={styles.marker}>{text.marker}</span>
          </div>
          <ol aria-label={text.order}>
            {text.events.map((label, index) => {
              const value = cutoffs[index];
              return (
                <li key={label} aria-current={visitStep === index ? 'step' : undefined}>
                  {value ? (
                    <label className={styles.choice}>
                      <input
                        type="radio"
                        name={group}
                        checked={value === cutoff}
                        onChange={() => setCutoff(value)}
                      />
                      <span className={styles.point} aria-hidden="true" />
                      <span>{label}</span>
                    </label>
                  ) : (
                    <span className={styles.middle}>
                      <span className={styles.tick} aria-hidden="true" />
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </fieldset>
      <FigureNote>
        <span aria-live="polite" aria-atomic="true">{cutoff === 'score' ? text.score : text.exposure}</span>
      </FigureNote>
    </figure>
  );
}
