import Image from "next/image";
import Link from "next/link";
import { initials } from "@/lib/format";
import type { Platform } from "@/lib/platforms";
import { img } from "@/lib/tmdb";

export function PlatformLogo({ platform, large }: { platform: Pick<Platform, "name" | "logo">; large?: boolean }) {
  const logo = img(platform.logo, large ? "w154" : "w92");
  return (
    <span className={large ? "plat-logo lg" : "plat-logo"}>
      {logo ? <Image src={logo} alt="" fill sizes={large ? "72px" : "44px"} /> : initials(platform.name)}
    </span>
  );
}

export function PlatformTile({ platform }: { platform: Platform }) {
  return (
    <Link className="plat-tile" href={`/platform/${platform.slug}`}>
      <PlatformLogo platform={platform} />
      <span className="ell">{platform.name}</span>
    </Link>
  );
}

/** Small pill links to other platforms, for the bottom of browse pages. */
export function PlatformPills({ platforms }: { platforms: Platform[] }) {
  return (
    <div className="row wrap-items" style={{ gap: 10 }}>
      {platforms.map((p) => (
        <Link key={p.slug} className="pill" href={`/platform/${p.slug}`}>
          {p.name}
        </Link>
      ))}
      <Link className="pill" href="/platforms">
        All platforms
      </Link>
    </div>
  );
}
