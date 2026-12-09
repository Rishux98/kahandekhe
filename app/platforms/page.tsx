import type { Metadata } from "next";
import Link from "next/link";
import { PlatformTile } from "@/components/PlatformTile";
import { getPlatforms, type Platform } from "@/lib/platforms";

export const revalidate = 86400; // the list itself is cached 30 days in lib/tmdb.ts

async function load(): Promise<Platform[]> {
  try {
    return await getPlatforms();
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const all = await load();
  const main = all.filter((p) => !p.addOn);
  return {
    title: "All OTT platforms in India — Netflix, Prime Video, JioHotstar & more",
    description: `Every streaming service in India in one place: ${main
      .slice(0, 6)
      .map((p) => p.name)
      .join(", ")}${main.length > 6 ? ` and ${main.length - 6} more` : ""}. See what's new and popular on each platform.`,
    alternates: { canonical: "/platforms" },
  };
}

export default async function PlatformsPage() {
  const all = await load();
  const main = all.filter((p) => !p.addOn);
  const addOns = all.filter((p) => p.addOn);

  return (
    <main className="wrap stack" style={{ gap: 40 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Platforms</span>
        </nav>
        <h1 className="t-h1">OTT platforms in India</h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          Every streaming service we track in India, most popular first. Pick one to see what’s new and popular on it.
        </p>
      </header>

      {all.length === 0 && <div className="notice">The platform list isn’t loading right now. Please try again in a minute.</div>}

      {main.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Streaming platforms</h2>
          </div>
          <div className="plat-grid">
            {main.map((p) => (
              <PlatformTile key={p.slug} platform={p} />
            ))}
          </div>
        </section>
      )}

      {addOns.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Add-on channels</h2>
          </div>
          <p className="t-small mu" style={{ marginBottom: 16 }}>
            Paid channels you subscribe to inside another app, like Prime Video Channels.
          </p>
          <div className="plat-grid">
            {addOns.map((p) => (
              <PlatformTile key={p.slug} platform={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
