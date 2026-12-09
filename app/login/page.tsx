import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  // Account pages are for signed-in use only; keep them out of search results.
  return { title: "Log in", robots: { index: false, follow: false } };
}

export default function LoginPage() {
  return (
    <main className="wrap" style={{ display: "grid", placeItems: "center", padding: "48px var(--pad) 64px" }}>
      <LoginForm />
    </main>
  );
}
