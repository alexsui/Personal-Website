import type { ReactNode } from 'react';

export default function FigureNote({ children }: { children: ReactNode }) {
  return (
    <figcaption className="figure-note">
      <svg width="32" height="28" viewBox="0 0 35 30" fill="none" aria-hidden="true">
        <path d="M31 23Q5 26 7 4M1 12L7 3L15 10" stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{children}</span>
    </figcaption>
  );
}
