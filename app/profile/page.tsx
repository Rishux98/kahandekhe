import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Your profile", robots: { index: false, follow: false } };
}

export default function ProfilePage() {
  return (
    <main className="wrap" style={{ display: "grid", placeItems: "center", padding: "48px var(--pad) 64px" }}>
      <ProfileView />
    </main>
  );
}
