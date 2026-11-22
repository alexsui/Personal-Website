import './globals.css';
import type { Metadata } from 'next';

// Served for URLs that match no route, including unsupported language prefixes such as /fr
// (the proxy rewrites those here). No language is known, so it offers both.
export const metadata: Metadata = {
  title: 'Page not found · 找不到頁面',
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center">
        <main className="container py-16 text-center space-y-10">
          <section>
            <h1 className="text-2xl font-display font-medium text-ink mb-3">Page not found</h1>
            <a href="/en" className="text-ink-muted underline underline-offset-4">
              Go to the English site
            </a>
          </section>
          <section lang="zh-Hant">
            <h2 className="text-2xl font-display font-medium text-ink mb-3">找不到頁面</h2>
            <a href="/zh" className="text-ink-muted underline underline-offset-4">
              前往中文網站
            </a>
          </section>
        </main>
      </body>
    </html>
  );
}
