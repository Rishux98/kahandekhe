import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Saira_Condensed, Teko } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WatchlistProvider } from "@/components/WatchlistProvider";
import { themeScript } from "@/components/ThemeToggle";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const teko = Teko({ subsets: ["latin", "devanagari"], weight: ["500", "600"], variable: "--f-teko", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
// Wordmark only (see components/Logo.tsx).
const saira = Saira_Condensed({ subsets: ["latin"], weight: "800", variable: "--f-saira", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--f-deva", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  verification: { google: "ElEaBk_u9rlxpKI1-TVB494yelasWGnXEt6Mi1a5DmY" },
  title: {
    default: "KahanDekhe — Where to watch movies & shows online in India",
    template: "%s | KahanDekhe",
  },
  description:
    "Find where to watch any movie or TV show in India — Netflix, Prime Video, JioHotstar, Zee5, SonyLIV, Aha and more. Kya dekhna hai? Kahan dekhe — sab ek jagah.",
  openGraph: { siteName: "KahanDekhe", locale: "en_IN", type: "website" },
};

export const viewport: Viewport = { themeColor: "#121215", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${teko.variable} ${inter.variable} ${deva.variable} ${saira.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {/* Sign-in and watchlist state (Firebase, in the browser). */}
        <AuthProvider>
          <WatchlistProvider>
            <Header />
            {children}
            <Footer />
            <BottomNav />
          </WatchlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}