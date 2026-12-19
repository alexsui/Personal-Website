'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from '@/components/ui/ThemeToggle';
import LanguageSwitch from '@/components/layout/LanguageSwitch';
import type { Locale } from '@/lib/i18n/config';

type Labels = {
  about: string;
  gallery: string;
  blog: string;
  contact: string;
  menu: string;
  theme: string;
  language: string;
};

export default function Header({ locale, labels }: { locale: Locale; labels: Labels }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const home = `/${locale}`;

  const isActive = (path: string) => {
    if (path === home) return pathname === home;
    return pathname.startsWith(path);
  };

  const navLinks = [
    { href: `${home}/about`, label: labels.about },
    { href: `${home}/blog`, label: labels.blog },
    { href: `${home}/projects`, label: labels.gallery },
    { href: `${home}/contact`, label: labels.contact },
  ];

  return (
    <header onKeyDown={(event) => { if (event.key === 'Escape') setMenuOpen(false); }} className="sticky top-0 z-50 bg-surface/80 dark:bg-surface-dark/80 backdrop-blur-lg">
      <div className="container flex items-center justify-between h-14 md:h-16">
        {/* Logo */}
        <Link
          href={home}
          onClick={() => setMenuOpen(false)}
          lang="en"
          className="whitespace-nowrap font-display text-xl md:text-2xl font-medium text-ink dark:text-ink-dark hover:opacity-70 transition-opacity"
        >
          Samuel Toh
        </Link>

        {/* Desktop Navigation */}
        <div className="flex items-center gap-1 min-[380px]:gap-3 md:gap-5">
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? 'page' : undefined}
                className={`px-3 py-1.5 text-sm font-medium tracking-wide transition-all duration-200 ${
                  isActive(link.href)
                    ? 'text-ink dark:text-ink-dark'
                    : 'text-ink-muted dark:text-ink-muted hover:text-ink dark:hover:text-ink-dark'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Thin divider */}
          <div className="hidden md:block w-px h-5 bg-border dark:bg-border-dark" />

          <LanguageSwitch locale={locale} label={labels.language} />

          <ThemeToggle label={labels.theme} />

          {/* Hamburger button — mobile only */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden flex flex-col justify-center items-center w-10 h-11 gap-1.5"
            aria-label={labels.menu}
            aria-expanded={menuOpen}
          >
            <span
              className={`block w-5 h-px bg-ink dark:bg-ink-dark transition-all duration-200 ${
                menuOpen ? 'rotate-45 translate-y-[3.5px]' : ''
              }`}
            />
            <span
              className={`block w-5 h-px bg-ink dark:bg-ink-dark transition-all duration-200 ${
                menuOpen ? '-rotate-45 -translate-y-[3.5px]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav className="md:hidden border-t border-border dark:border-border-dark">
          <div className="container py-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`px-3 py-2.5 text-sm font-medium tracking-wide rounded-lg transition-all duration-200 ${
                  isActive(link.href)
                    ? 'text-ink dark:text-ink-dark bg-ink/5 dark:bg-ink-dark/5'
                    : 'text-ink-muted hover:text-ink dark:hover:text-ink-dark hover:bg-ink/5 dark:hover:bg-ink-dark/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {/* Bottom border line */}
      <div className="h-px bg-border dark:bg-border-dark" />
    </header>
  );
}
