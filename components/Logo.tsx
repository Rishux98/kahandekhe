import Link from "next/link";

/** The pin-and-play mark (same drawing as app/icon.svg), inline so it stays sharp at any size. */
function Mark() {
  return (
    <svg className="mk" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#FF8A1F" />
      <path d="M32 54C32 54 16 38 16 26A16 16 0 1 1 48 26C48 38 32 54 32 54Z" fill="#15120F" />
      <path d="M27 17.5L41.5 26L27 34.5Z" fill="#FF8A1F" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="KahanDekhe home">
      <Mark />
      <span>
        Kahan<b>Dekhe</b>
      </span>
    </Link>
  );
}
