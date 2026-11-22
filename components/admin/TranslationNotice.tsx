import AuthGate from './AuthGate';

/** Admin-only line explaining that a translation is hidden until it is refreshed. */
export default function TranslationNotice({ notice }: { notice: string | null }) {
  if (!notice) return null;
  return (
    <AuthGate>
      <p lang="en" role="note" className="my-2 text-xs text-amber-700 dark:text-amber-400">
        {notice}
      </p>
    </AuthGate>
  );
}
