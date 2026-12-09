import Link from "next/link";
import { PlayIcon } from "./icons";

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="KahanDekhe home">
      <span className="mk">
        <PlayIcon size={16} />
      </span>
      <span>
        Kahan<b>Dekhe</b>
      </span>
    </Link>
  );
}
