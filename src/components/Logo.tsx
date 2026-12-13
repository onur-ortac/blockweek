// LOGO-01…04: the Blockweek "stairs" mark, drawn on a 16 × 16 grid. One source
// path (LOGO_PATH) is shared with public/favicon.svg, public/logo.svg and the
// social image; `currentColor` picks up the accent token (THEME-02).
export const LOGO_PATH = 'M1 14.5H5.5V10.5H9.5V6.5H13.5V1';

export function Logo({ className = 'size-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinejoin="miter"
    >
      <path d={LOGO_PATH} />
    </svg>
  );
}
