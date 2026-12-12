/** Penanda "baris ini bisa dibuka". Bergeser saat induknya (`group`) disorot. */
export function Panah() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4 shrink-0 text-brand transition-transform duration-150 group-hover:translate-x-1"
    >
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
