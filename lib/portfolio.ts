import { sourceHashFor, type LocalizedPost, type LocalizedProfile } from './i18n/translations.ts';
import type { Locale } from './i18n/config.ts';

// Editorial links and artwork are tied to the reviewed source. Titles and
// summaries always come directly from the localized article.
export const profileRevision = 'fe3fecddf439cd2f';

// The ranking and retrieval gains came from separate experiments.
const momoHighlight = {
  zh: '在 momo 的兩次 A/B 測試中，優化排序模型讓廣告點擊率（CTR）相對提升 6.75%，調整召回與篩選策略則提高了每人平均廣告花費。',
  en: 'Improved momo’s ad ranking model, lifting CTR by 6.75%. In a separate A/B test, a revised retrieval and filtering strategy increased ad spend per user.',
};

export function selectHighlights(view: LocalizedProfile | null) {
  if (!view) return [];
  if (sourceHashFor('profile', view.source) !== profileRevision) return view.highlights;
  return view.highlights.map((item) =>
    item.label === 'momo' ? { ...item, text: momoHighlight[view.locale] } : item
  );
}

const rankingRevision = '93b06f5ce1b1811d';
const reviewRevision = 'c04c3f36fd10bfb0';

const picks = [
  {
    slug: 'ctr-improvement-and-business-metrics',
    revision: rankingRevision,
    company: 'momo',
    card: 'ranking' as const,
    question: {
      zh: '點擊次數增加了，\n為什麼廣告花費幾乎沒變？',
      en: 'Ads got more clicks. Why did advertisers spend about the same?',
    },
    lead: {
      zh: '我比較了新舊排序選出的廣告，發現新排序較常選到單次點擊成本較低的廣告。',
      en: 'I compared the ads selected by the old and new rankings. The new ranking favored ads that cost less per click.',
    },
  },
  {
    slug: 'building-product-hardest-part-is-not-tech',
    revision: reviewRevision,
    company: 'Tenfold AI',
    card: 'review' as const,
    question: {
      zh: '同樣是請 AI 審閱文件，\n大家想確認的是什麼？',
      en: '“Can you check this document?” What should the AI look for?',
    },
    lead: {
      zh: '我和同事拿同一份文件請教幾位專家，才發現有人需要逐段比對內容，有人只想先找出基本錯誤。',
      en: 'My colleagues and I discussed the same document with several experts. Some people wanted a detailed comparison. Others just wanted to catch basic mistakes.',
    },
  },
];

export function featureFor(post: LocalizedPost) {
  const pick = picks.find((item) => item.slug === post.source.slug);
  return pick && !post.source.draft && sourceHashFor('post', post.source) === pick.revision ? pick : undefined;
}

export function selectWriting(posts: LocalizedPost[], locale: Locale) {
  const available = posts.filter((p) => !p.source.draft && p.locale === locale);
  const selected = picks.flatMap((pick) => available.filter((p) => p.source.slug === pick.slug));
  return [...selected, ...available.filter((p) => !selected.includes(p))].slice(0, 2).map((post) => {
    const feature = featureFor(post);
    return {
      slug: post.source.slug,
      title: post.title,
      summary: post.summary,
      question: feature?.question[locale],
      lead: feature?.lead[locale],
      company: feature?.company,
    };
  });
}

// Only replace dividers in the specific reviewed versions of the older essays.
// New posts use their own Markdown headings.
const sectionLabels: Record<string, Record<Locale, string[]>> = {
  [rankingRevision]: {
    zh: ['花費為什麼持平？', '點擊之後的轉換', '點擊、花費與轉換之間的取捨'],
    en: ['Why did spend stay flat?', 'Conversions after the click', 'Weighing clicks, ad spend, and conversions'],
  },
  [reviewRevision]: {
    zh: ['誰會用這份審查結果？', '長文件的成本與取捨'],
    en: ['Who would use the review?', 'The cost of reviewing long documents'],
  },
  '041a9fbd5221a3cb': {
    zh: ['點開商品，再回到列表', '歷史行為該截到哪一刻？', '把點擊配對到曝光', '按下「返回」前後的紀錄'],
    en: ['Opening a product and returning to the list', 'Where should the history stop?', 'Matching clicks to impressions', 'The logs before and after tapping Back'],
  },
  ad510f19e9e9c010: {
    zh: ['接入資料的六個步驟', '不同來源的 schema', '增量更新', '部署與排程', '下一個資料來源的檢查清單'],
    en: ['Six steps for bringing in data', 'Schemas across sources', 'Incremental updates', 'Deployment and scheduling', 'A checklist for the next source'],
  },
};

export function articleLabels(post: LocalizedPost) {
  return sectionLabels[sourceHashFor('post', post.source)]?.[post.locale] ?? [];
}
