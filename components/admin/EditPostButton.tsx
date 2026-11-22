'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import EditButton from './EditButton';
import EditorPanel from './EditorPanel';
import PostEditor from './PostEditor';
import { DbPost } from '@/lib/db/types';
import type { Locale } from '@/lib/i18n/config';

// Always receives the raw database record, never a translated view.
export default function EditPostButton({ post, sourceLocale }: { post: DbPost; sourceLocale: Locale }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  if (!session) return null;

  return (
    <>
      <EditButton onClick={() => setOpen(true)} />
      <EditorPanel
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Post"
      >
        <PostEditor post={post} sourceLocale={sourceLocale} onClose={() => setOpen(false)} />
      </EditorPanel>
    </>
  );
}
