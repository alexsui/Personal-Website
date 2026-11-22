import type { DbAboutSection, DbCollection, DbPost, DbProfile } from '../../lib/db/types.ts';
import type { OverlayIndex } from '../../lib/i18n/overlay-store.ts';
import {
  sourceHashFor,
  type AboutOverlay,
  type CollectionOverlay,
  type PostOverlay,
  type ProfileOverlay,
} from '../../lib/i18n/translations.ts';

export function post(overrides: Partial<DbPost> = {}): DbPost {
  return {
    id: 'post-1',
    slug: 'ctr-lift',
    title: 'CTR 提升之後',
    date: '2026-09-19',
    summary: 'CTR 相對提升 6.75%。',
    content: '實驗中 CTR 相對提升約 6.75%。\n\n{{recall-outcomes}}\n\n[關於我](/about)',
    tags: ['recommendation system'],
    cover_url: null,
    draft: false,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-02T00:00:00Z',
    ...overrides,
  };
}

export function postOverlay(source: DbPost, overrides: Partial<PostOverlay> = {}): PostOverlay {
  return {
    sourceLocale: 'zh',
    sourceHash: sourceHashFor('post', source),
    status: 'published',
    title: 'After the CTR lift',
    summary: 'CTR rose 6.75% in relative terms.',
    content: 'CTR rose by about 6.75% in relative terms.\n\n{{recall-outcomes}}\n\n[About me](/about)',
    ...overrides,
  };
}

export function profile(overrides: Partial<DbProfile> = {}): DbProfile {
  return {
    id: 'profile-1',
    name: 'Samuel Toh',
    chinese_name: '杜得人',
    bio: 'I work on recommendation systems.',
    photo_url: '/images/profile.jpg',
    email: 'someone@example.com',
    social: {},
    cta: { label: 'About me', href: '/about' },
    highlights: [{ text: 'Shipped a 6.75% relative CTR lift at momo.', label: 'momo', url: 'https://example.com/momo' }],
    updated_at: '2026-10-02T00:00:00Z',
    ...overrides,
  };
}

export function profileOverlay(source: DbProfile, overrides: Partial<ProfileOverlay> = {}): ProfileOverlay {
  return {
    sourceLocale: 'en',
    sourceHash: sourceHashFor('profile', source),
    status: 'published',
    bio: '我做推薦系統。',
    ctaLabel: '關於我',
    highlights: [{ text: '在 momo 讓 CTR 相對提升 6.75%。', label: 'momo' }],
    ...overrides,
  };
}

export function aboutSection(overrides: Partial<DbAboutSection> = {}): DbAboutSection {
  return {
    id: 'about-1',
    type: 'experience',
    title: 'momo',
    subtitle: 'Machine Learning Engineer',
    date_start: 'May 2026',
    date_end: 'Present',
    url: 'https://example.com/momo',
    content: { bullets: ['Lifted CTR by **6.75%**.'], location: 'Taipei', logo_url: '/images/companies/momo.png' },
    sort_order: 1,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-02T00:00:00Z',
    ...overrides,
  };
}

export function aboutOverlay(source: DbAboutSection, overrides: Partial<AboutOverlay> = {}): AboutOverlay {
  return {
    sourceLocale: 'en',
    sourceHash: sourceHashFor('about', source),
    status: 'published',
    title: 'momo',
    subtitle: '機器學習工程師',
    date_start: '2026 年 5 月',
    date_end: '至今',
    content: { bullets: ['CTR 提升 **6.75%**。'], location: '台北' },
    ...overrides,
  };
}

export function collection(overrides: Partial<DbCollection> = {}): DbCollection {
  return {
    id: 'collection-1',
    slug: 'alishan',
    title: 'Alishan',
    date: '2026-02-19',
    end_date: '2026-02-21',
    location: 'Chiayi, Taiwan',
    description: 'A few days in the forest.',
    cover_photo_id: null,
    created_at: '2026-03-24T00:00:00Z',
    updated_at: '2026-03-24T00:00:00Z',
    ...overrides,
  };
}

export function collectionOverlay(source: DbCollection, overrides: Partial<CollectionOverlay> = {}): CollectionOverlay {
  return {
    sourceLocale: 'en',
    sourceHash: sourceHashFor('collection', source),
    status: 'published',
    title: '阿里山',
    location: '台灣嘉義',
    description: '在森林裡的幾天。',
    ...overrides,
  };
}

export function overlays(parts: Partial<OverlayIndex> = {}): OverlayIndex {
  return { posts: new Map(), profile: null, about: new Map(), collections: new Map(), ...parts };
}

export function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
