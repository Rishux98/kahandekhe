<p align="center">
  <img src="app/icon.svg" width="72" alt="KahanDekhe logo">
</p>

<h1 align="center">KahanDekhe</h1>

<p align="center">
  <b>Har movie. Har OTT. Ek search.</b><br>
  Find where to legally watch any movie or web series in India: Netflix, Prime Video, JioHotstar, Zee5, SonyLIV, aha and more.
</p>

<p align="center">
  <a href="https://kahandekhe.vercel.app"><b>Live site →</b></a>
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-ffca28?logo=firebase&logoColor=black">
  <img alt="TMDB" src="https://img.shields.io/badge/Data-TMDB%20%2B%20JustWatch-01b4e4?logo=themoviedatabase&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel">
</p>

<p align="center">
  <img src="docs/screenshots/home-dark.jpg" alt="KahanDekhe home page in dark mode" width="900">
</p>

## Features

- **Where to watch in India:** every movie and show page lists streaming, free-with-ads, rent and buy options, with a button straight to the platform.
- **Season by season:** TV shows have a season picker, because different seasons are often on different platforms. Each season has its own trailer too.
- **What's new and what's coming:** *New on OTT* shows what just arrived; *Coming to OTT* shows confirmed OTT dates, upcoming seasons and films still in theatres.
- **Browse your way:** by platform, language (Hindi, Tamil, Telugu, Malayalam and more), genre, or actor and director.
- **Watchlist:** sign in with Google or email and save titles to your own list, synced across devices.
- **Fast and searchable:** server-rendered pages with caching, structured data for Google, a sitemap, and light and dark themes.
- **Works on phones:** a mobile layout with a bottom navigation bar.

## Screenshots

| Movie page | TV show page with season picker |
|---|---|
| <img src="docs/screenshots/movie.jpg" alt="Movie page: where to watch Kalki 2898 AD in India"> | <img src="docs/screenshots/tv.jpg" alt="TV page: where to watch Panchayat, season by season"> |
| **Coming to OTT** | **Platform page** |
| <img src="docs/screenshots/coming-to-ott.jpg" alt="Coming to OTT: confirmed release dates"> | <img src="docs/screenshots/platform.jpg" alt="What to watch on Netflix in India"> |

| Light mode | Mobile |
|---|---|
| <img src="docs/screenshots/home-light.jpg" alt="Home page in light mode" width="560"> | <img src="docs/screenshots/mobile.jpg" alt="Movie page on a phone" width="240"> |

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Data | TMDB API; streaming availability from JustWatch (via TMDB) |
| Sign-in and watchlist | Firebase Authentication and Cloud Firestore (loaded only when needed) |
| Hosting | Vercel, with incremental static regeneration |
| Styling | Plain CSS with design tokens, no UI library |

## Run it locally

1. Get a TMDB token: make a free account at themoviedb.org → Settings → API → copy the **API Read Access Token** (the long one).
2. Set it up:
   ```bash
   npm install
   cp .env.example .env.local   # then paste the token into TMDB_READ_TOKEN
   npm run dev
   ```
3. Open http://localhost:3000 and search for a movie.

## Set up sign-in (Firebase)

Sign-in runs in the browser with Firebase Auth (Google, and email + password).

1. On [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (Google Analytics not needed).
2. **Build → Authentication → Get started → Sign-in method**: enable **Google** and **Email/Password**.
3. **Project settings → General → Your apps → Web (`</>`)**: register an app, then copy `apiKey`, `authDomain`, `projectId` and `appId` into `.env.local` as the `NEXT_PUBLIC_FIREBASE_*` values from `.env.example`. Restart `npm run dev`.
4. **Authentication → Settings → Authorized domains**: add your live domain (e.g. `kahandekhe.vercel.app` and any custom domain). `localhost` is there by default.
5. On Vercel, add the same four `NEXT_PUBLIC_FIREBASE_*` variables and redeploy (they're built into the page, so a redeploy is needed after changing them).

Without these values the site still works; `/login` just says sign-in isn't set up.

### Watchlist (Firestore)

6. **Build → Firestore Database → Create database**: pick a location near your users (e.g. `asia-south1` Mumbai) and start in **production mode**.
7. **Firestore → Rules**: replace everything with the contents of [`firestore.rules`](firestore.rules) and click **Publish**. These rules let each signed-in user read and change only their own watchlist. Re-publish whenever `firestore.rules` changes.

Watchlists live at `users/{uid}/watchlist/{movie-123 | tv-456}` and store what a poster card needs (title, poster, date, language, rating), so `/watchlist` needs no TMDB call.

## Deploy to Vercel (free)

1. Push this folder to a new GitHub repo.
2. On vercel.com → Add New Project → import the repo.
3. Add environment variables `TMDB_READ_TOKEN` and `NEXT_PUBLIC_SITE_URL` (e.g. `https://kahandekhe.vercel.app`).
4. Deploy. Every push to `main` redeploys automatically.

## Pages

| Route | What it does |
|---|---|
| `/` | Hero search, Trending today, New on Netflix / Prime Video / JioHotstar (movies + series), popular Indian movies, language & genre links |
| `/movie/[id]-[slug]` | The main page: where to watch in India (stream / free / rent / buy), story, trailer (loads on tap), cast, similar movies, FAQ, quick facts, ad slots. Wrong slugs redirect to the right URL. |
| `/tv/[id]-[slug]` | TV show page: where to watch in India with a season picker (per-season availability), seasons & episodes, ongoing/ended status, India rating, cast, trailer, similar shows, FAQ, `TVSeries` + `FAQPage` data |
| `/movies`, `/tv` | Popular movies / TV shows you can watch in India |
| `/platforms` | Every OTT platform in India (from TMDB's list), with add-on channels listed separately |
| `/platform/[slug]` | New and popular movies and series on one platform, e.g. `/platform/netflix` |
| `/new-on-ott` | Latest releases now streaming, grouped by platform |
| `/coming-to-ott` | Upcoming: movies with a confirmed India OTT date (platform when TMDB names it), new seasons of shows on Indian platforms (next 60 days), new Indian series, and recent Indian theatrical films not streaming yet |
| `/language/[slug]` | New on OTT, popular movies, popular web series and best-rated movies in one language, e.g. `/language/hindi`. Other spellings (`bangla`, `oriya`) redirect; a language with nothing to watch is noindex |
| `/genre/[slug]` | New on OTT, popular movies, popular web series, popular Indian movies and best-rated movies in one genre, e.g. `/genre/comedy`. Movie and TV genres are merged by name (Action also includes TV's "Action & Adventure"); old `/genre/28-action` links redirect; an empty genre is noindex |
| `/person/[id]-[slug]` | Actor / director page: photo, role, age, birthplace, known for, biography, full movie and TV filmography (roles merged per title; talk-show, news and "Self" appearances left out), `Person` data. Old `/person/123` links redirect |
| `/watchlist` | The signed-in user's saved movies and shows (filter all / movies / TV, remove). Not indexed |
| `/login`, `/profile` | Log in with Google or email + password (sign up, password reset); profile with sign-out. Not indexed |
| `/search?q=` | Movies, TV shows and people results (not indexed by Google) |
| `robots.txt` | Allows crawling, blocks `/search`, `/login`, `/profile` and `/watchlist` |
| `sitemap.xml` | Home, browse pages, every main platform page, and popular-in-India + trending movie and TV pages (~350 URLs). Rebuilt daily |

SEO built in: one H1 per page, breadcrumbs, canonical URLs, page titles like *"Where to watch X (2024) online in India"*, `Movie` + `FAQPage` structured data, server-rendered HTML.

## Project layout

```
app/
  layout.tsx            fonts, header, footer, mobile bottom nav
  globals.css           design tokens + all component styles (from the design file)
  page.tsx              home
  movie/[slug]/page.tsx movie detail
  tv/[slug]/page.tsx    TV show detail
  search/page.tsx       search
  movies/, tv/          popular in India
  platforms/, platform/[slug]/, new-on-ott/   browse by platform
  coming-to-ott/        upcoming releases
  language/[slug]/      by language
  genre/[slug]/         by genre
  person/[slug]/        person detail
  login/, profile/, watchlist/   account pages (client-side, Firebase)
components/             Header, Footer, BottomNav, TitleCard, WhereToWatch, Trailer, AdSlot …
lib/
  tmdb.ts               ← the ONLY place that calls TMDB; all caching rules live here
  providers.ts          platform colours, names, watch links, grouping into stream/rent/buy
  platforms.ts          India's platform list from TMDB, matched by name (no hardcoded ids)
  upcoming.ts           builds /coming-to-ott from four TMDB sources
  languages.ts          language slugs ↔ codes, featured languages
  genres.ts             TMDB movie + TV genres merged by name
  people.ts             cleans and merges a person's credits
  firebase.ts           Firebase app + auth (browser only, lazy-loaded)
  firebase-db.ts        Firestore (loaded only for signed-in visitors)
  watch-item.ts         watchlist item shape + converters (safe on the server)
  watchlist.ts          watchlist reads/writes in Firestore (browser only)
  format.ts             slugs, dates, runtime, India release info
  types.ts              TMDB response types
docs/screenshots/       images used in this README
firestore.rules         Firestore security rules (paste into the Firebase console)
```

## Caching

- Movie and TV pages are built on first visit, then served from cache and refreshed every **12 h** (`revalidate`).
- Home rails and browse pages refresh every **3 h**; search results are cached **1 h**.
- India's platform list is cached **30 days**.
- `sitemap.xml` is rebuilt once a **day**; its TMDB calls use the same daily cache so they don't make it refresh sooner. Its URLs use `NEXT_PUBLIC_SITE_URL`.
- All TMDB requests go through `lib/tmdb.ts`, so adding Upstash Redis later (search cache, rate limiting) is a change in one file.

## Before you earn money from this

- TMDB's free API key is for **non-commercial** use. Before turning on ads or affiliate links, email TMDB for a commercial licence.
- Keep the TMDB and JustWatch credit in the footer (already there) — it's required.

## Known gaps and next steps

- "Watch on …" buttons open a search for the title on Netflix, Prime Video, YouTube and Apple TV. For other platforms they open TMDB's watch page for the title. Proper deep links (and affiliate links) come later in `lib/providers.ts`.
- TMDB doesn't give rental/purchase prices, so rows show "Rent" / "Buy" instead of ₹ amounts.
- Discover can't sort by the date a title *arrived* on a platform, so "new on" lists sort by release date (only titles already released, with a few votes).
- "Notify me" alerts are placeholders. Login and the watchlist work once Firebase is set up.

## Credits

Movie and TV data from [TMDB](https://www.themoviedb.org/). Streaming availability from [JustWatch](https://www.justwatch.com/). This product uses the TMDB API but is not endorsed or certified by TMDB.
