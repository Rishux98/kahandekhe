import type { Metadata } from "next";
import { WatchlistView } from "@/components/WatchlistView";

export async function generateMetadata(): Promise<Metadata> {
  // Personal page: keep it out of search results.
  return { title: "Your watchlist", robots: { index: false, follow: false } };
}

export default function WatchlistPage() {
  return (
    <main className="wrap stack" style={{ gap: 24, paddingTop: 32 }}>
      <h1 className="t-h1">Your watchlist</h1>
      <WatchlistView />
    </main>
  );
}
