'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import AuthGate from '@/components/admin/AuthGate';
import MomentUploader from '@/components/admin/MomentUploader';
import DeletablePhoto from '@/components/admin/DeletablePhoto';
import type { Locale } from '@/lib/i18n/config';

type Collection = {
  slug: string;
  title: string;
  dateTime: string;
  dateFormatted: string;
  location: string;
  description: string;
  coverUrl: string;
  photoCountLabel: string;
  /** Admin-only translation status; null when current. */
  adminNotice: string | null;
};

type Props = {
  locale: Locale;
  collections: Collection[];
  moments: Array<{ id: string; url: string; storagePath: string }>;
  labels: { albums: string; moments: string; momentAlt: string; noAlbums: string; noMoments: string };
};

export default function GalleryTabs({ locale, collections, moments, labels }: Props) {
  const [tab, setTab] = useState<'stories' | 'moments'>('stories');

  return (
    <>
      {/* Tabs */}
      <div className="flex items-center gap-6 mb-10">
        <button
          onClick={() => setTab('stories')}
          aria-pressed={tab === 'stories'}
          className={`text-sm font-medium transition-colors ${
            tab === 'stories'
              ? 'text-ink dark:text-ink-dark underline underline-offset-4'
              : 'text-ink-muted hover:text-ink dark:hover:text-ink-dark'
          }`}
        >
          {labels.albums}
        </button>
        <span className="w-1 h-1 rounded-full bg-ink-muted" />
        <button
          onClick={() => setTab('moments')}
          aria-pressed={tab === 'moments'}
          className={`text-sm font-medium transition-colors ${
            tab === 'moments'
              ? 'text-ink dark:text-ink-dark underline underline-offset-4'
              : 'text-ink-muted hover:text-ink dark:hover:text-ink-dark'
          }`}
        >
          {labels.moments}
        </button>
      </div>

      {/* Stories tab */}
      {tab === 'stories' && (
        <>
          {collections.length > 0 ? (
            <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
              {collections.map((collection) => (
                <Link
                  key={collection.slug}
                  href={`/${locale}/projects/${collection.slug}`}
                  className="group block py-10 first:pt-0 last:pb-0"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 items-start">
                    <div className="overflow-hidden rounded-xl">
                      <Image
                        src={collection.coverUrl}
                        alt={collection.title}
                        width={400}
                        height={300}
                        className="w-full h-36 object-cover group-hover:opacity-80 transition-opacity duration-300"
                      />
                    </div>
                    <div>
                      <h2 className="font-display text-3xl font-medium text-ink dark:text-ink-dark group-hover:opacity-60 transition-opacity mb-2">
                        {collection.title}
                      </h2>
                      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-label text-ink-muted mb-3">
                        <span>{collection.location}</span>
                        <span className="w-1 h-1 rounded-full bg-ink-muted" />
                        <time dateTime={collection.dateTime}>
                          {collection.dateFormatted}
                        </time>
                        <span className="w-1 h-1 rounded-full bg-ink-muted" />
                        <span>{collection.photoCountLabel}</span>
                      </div>
                      {collection.description && (
                        <p className="text-sm text-ink-secondary dark:text-ink-dark-secondary leading-relaxed">
                          {collection.description}
                        </p>
                      )}
                      {collection.adminNotice && (
                        <AuthGate>
                          <p lang="en" role="note" className="mt-2 text-xs text-amber-700 dark:text-amber-400">{collection.adminNotice}</p>
                        </AuthGate>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-ink-muted py-10">{labels.noAlbums}</p>
          )}
        </>
      )}

      {/* Moments tab */}
      {tab === 'moments' && (
        <>
          {moments.length > 0 ? (
            <div className="columns-2 sm:columns-3 gap-4 space-y-4">
              {moments.map((moment) => (
                <div
                  key={moment.id}
                  className="break-inside-avoid overflow-hidden rounded-xl"
                >
                  <DeletablePhoto
                    id={moment.id}
                    url={moment.url}
                    storagePath={moment.storagePath}
                    alt={labels.momentAlt}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-ink-muted py-10">{labels.noMoments}</p>
          )}

          {/* Moment uploader for authenticated users */}
          <AuthGate>
            <div className="mt-12 pt-10 border-t border-border dark:border-border-dark">
              <h3 lang="en" className="text-sm font-medium uppercase tracking-[0.12em] text-ink-muted mb-4">Upload Moments</h3>
              <MomentUploader />
            </div>
          </AuthGate>
        </>
      )}
    </>
  );
}
