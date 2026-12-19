import type { Locale } from './i18n/config.ts';
import { sourceHashFor, type LocalizedPost } from './i18n/translations.ts';

type Passage = Record<Locale, string>;
type Selection = {
  marks: Passage[];
  bold?: Passage[];
  closing: Passage;
};

// Match exact excerpts of the reviewed revision. Existing Markdown emphasis,
// lists and figures stand on their own. The excerpts never replace the source.
const selections: Record<string, Selection> = {
  // FairCDSR
  '05f9f07689cbe522': {
    marks: [{
      zh: '把多個 domain 的資料放在一起訓練時，原本的差距也可能隨著資訊轉移被放大。',
      en: 'When a model is trained on data from multiple domains, the existing gap can also widen as information is transferred.',
    }],
    closing: {
      zh: '我會更仔細地想，這些樣本提供了哪些學習訊號，以及模型學到的表示有沒有把這些訊號保留下來。',
      en: 'I’ll think more carefully about what learning signal these samples provide, and whether the representations the model learns preserve that signal.',
    },
  },

  // Impression data
  '041a9fbd5221a3cb': {
    marks: [{
      zh: '對曝光來說已經發生的事，對模型原本那次預測來說，卻是未來的資訊。',
      en: 'Something that had already happened by the time of the impression was still in the future when the model made its original prediction.',
    }],
    bold: [{
      zh: '只保留模型評分當下就能取得的瀏覽紀錄',
      en: 'keep only the views available when the model scored the products',
    }],
    closing: {
      zh: '如果回到模型評分的那一刻，光靠當時拿得到的資料，我能算出這筆樣本裡的每個特徵嗎？',
      en: 'If I went back to the moment the model made its prediction, could I compute every feature in the sample using only the data available then?',
    },
  },

  // Ad ranking and business metrics
  '93b06f5ce1b1811d': {
    marks: [{
      zh: '新的排序與篩選方式，讓點擊單價較低的廣告更常被選出。',
      en: 'the new ranking and filtering selected ads with a lower cost per click more often.',
    }],
    closing: {
      zh: '之後再看到模型的某個指標進步，我會想繼續看它改變了哪些出廣行為，以及這些變化最後有沒有帶來我們真正想改善的結果。',
      en: 'The next time I see one of a model’s metrics improve, I’ll want to keep looking at which ad-serving behaviors it changed, and whether those changes ultimately produce the outcomes we really want to improve.',
    },
  },

  // Recommendation retrieval
  b29724290f71e9e8: {
    marks: [
      {
        zh: '最後選模型時，我仍會回到召回評估，看它能補回多少目標商品。',
        en: 'When choosing the final model, I still went back to the retrieval evaluation to see how many target products it could recover.',
      },
      {
        zh: '排序模型給的分數看起來還可以，曝光後得到的點擊卻比較少。',
        en: 'The ranking model’s scores looked fine, but impressions brought in fewer clicks.',
      },
    ],
    bold: [
      {
        zh: '讓更多版位能顯示廣告',
        en: 'the new retrieval system could fill more of those slots',
      },
      {
        zh: '第一頁的實驗組 CTR 就比較低',
        en: 'the treatment group’s CTR was already lower on the first page',
      },
      {
        zh: '實驗組的每人平均廣告花費顯著高於對照組',
        en: 'ad spend per user was significantly higher in the treatment group than in the control group',
      },
    ],
    closing: {
      zh: '下次做類似專案，我會更早準備好候選來源、預測與曝光結果的對照，也會先用小流量觀察新候選通過排序後的表現，再決定怎麼放大配額。',
      en: 'Next time I work on a similar project, I’ll prepare the mapping between candidate sources, predictions, and impression outcomes earlier, and first use a small amount of traffic to observe how new candidates perform after ranking before deciding how to scale up their quota.',
    },
  },

  // Product development
  c04c3f36fd10bfb0: {
    marks: [{
      zh: '還沒釐清這個版本要先服務誰，以及做到什麼程度才算完成。',
      en: 'we hadn’t yet clarified who this version should serve first, and how far it had to go to count as done.',
    }],
    bold: [{
      zh: '同一份文件、同一個結果，得到的評價差很多',
      en: 'the same document and the same result got very different reactions',
    }],
    closing: {
      zh: '我現在會更想先知道：這是誰在什麼情況下遇到的問題？他拿到結果後要做什麼？我們又會怎麼判斷這個版本有沒有幫上忙？',
      en: 'Now I want to know first: who runs into this problem, and in what situation? What will they do with the result? And how will we judge whether this version actually helped?',
    },
  },

  // Data pipeline
  ad510f19e9e9c010: {
    marks: [{
      zh: '後來我比較希望每個階段都能先有可以檢查的結果。',
      en: 'After that, I started checking the output of each stage before moving on.',
    }],
    bold: [{
      zh: '中斷後可以從已記錄的位置繼續',
      en: 'a run could resume from the recorded position after an interruption',
    }],
    closing: {
      zh: '之後再接入新的資料，就有一份可以對照的流程，再根據來源的特性調整。',
      en: 'Now, when integrating new data, I have a process to check against, which I then adjust to the characteristics of the source.',
    },
  },
};

export type ArticleEmphasis = {
  marks: string[];
  bold: string[];
  closing: string;
};

export function articleEmphasis(post: LocalizedPost): ArticleEmphasis | undefined {
  if (post.source.draft) return;
  const selection = selections[sourceHashFor('post', post.source)];
  if (!selection) return;
  const translate = (pair: Passage) => pair[post.locale];
  return {
    marks: selection.marks.map(translate),
    bold: selection.bold?.map(translate) ?? [],
    closing: translate(selection.closing),
  };
}
