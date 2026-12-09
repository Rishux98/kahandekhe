import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { BellIcon, BookmarkIcon, PlayIcon, StarIcon } from "@/components/icons";
import { TitleCard } from "@/components/TitleCard";
import { Trailer } from "@/components/Trailer";
import { WhereToWatch } from "@/components/WhereToWatch";
import { formatDate, indiaRelease, initials, languageName, movieHref, parseIdFromSlug, runtime, year } from "@/lib/format";
import { groupOffers, providerLabel, streamingNames, watchUrl } from "@/lib/providers";
import { getMovie, img, REGION, TmdbError } from "@/lib/tmdb";
import type { MovieDetails } from "@/lib/types";

// Rebuild each movie page in the background at most every 12 hours.
export const revalidate = 43200;

// No pages are pre-built; each movie page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// One TMDB call per request, shared by generateMetadata and the page.
const load = cache(async (slug: string): Promise<MovieDetails> => {
  const id = parseIdFromSlug(slug);
  if (!id) notFound();
  try {
    return await getMovie(id);
  } catch (e) {
    if (e instanceof TmdbError && e.status === 404) notFound();
    throw e;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = await load(slug);
  const where = streamingNames(m["watch/providers"].results[REGION]);
  const y = year(m.release_date);
  const title = `Where to watch ${m.title}${y ? ` (${y})` : ""} online in India`;
  const description = where.length
    ? `${m.title} is streaming on ${listJoin(where)} in India. See all options to stream, rent or buy, plus cast, trailer and ratings.`
    : `Find out where to watch ${m.title} online in India — streaming, rent and buy options, cast, trailer and ratings.`;
  const poster = img(m.poster_path, "w500");
  return {
    title,
    description,
    alternates: { canonical: movieHref(m) },
    openGraph: { title, description, images: poster ? [poster] : undefined, type: "video.movie" },
  };
}

export default async function MoviePage({ params }: Props) {
  const { slug } = await params;
  const m = await load(slug);

  // Old or wrong slug (e.g. title changed on TMDB): send to the canonical URL.
  const canonical = movieHref(m);
  if (`/movie/${slug}` !== canonical) permanentRedirect(canonical);

  const region = m["watch/providers"].results[REGION];
  const groups = groupOffers(region);
  const best = groups.find((g) => (g.kind === "stream" || g.kind === "free") && g.providers.length)?.providers[0];
  const where = streamingNames(region);
  const rel = indiaRelease(m);
  const director = m.credits.crew.find((c) => c.job === "Director");
  const cast = m.credits.cast.slice(0, 12);
  const crew = m.credits.crew.filter((c) => ["Director", "Screenplay", "Writer", "Original Music Composer"].includes(c.job)).slice(0, 3);
  const trailer =
    m.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
    m.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer");
  const similar = (m.recommendations.results.length ? m.recommendations.results : m.similar.results).slice(0, 12);
  const languages = m.spoken_languages.map((l) => l.english_name).filter(Boolean);
  const backdrop = img(m.backdrop_path, "w1280");
  const poster = img(m.poster_path, "w500");
  const y = year(m.release_date);
  const faqs = buildFaqs(m, where, groups, rel.digital);

  return (
    <>
      <JsonLd data={movieJsonLd(m, director?.name, faqs)} />

      <div className="backdrop">
        {backdrop && (
          <div className="bg">
            <Image src={backdrop} alt="" fill priority sizes="100vw" />
          </div>
        )}
        <div className="wrap mv-hero">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/movies">Movies</Link>
            <span aria-hidden="true">›</span>
            <Link href={`/language/${slugLang(m.original_language)}`}>{languageName(m.original_language)}</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page" style={{ color: "#fff" }}>
              {m.title}
            </span>
          </nav>

          <div className="mv-hero-grid">
            <div className="poster">
              {poster ? <Image src={poster} alt={`${m.title} poster`} fill priority sizes="240px" /> : <span className="pt">{m.title}</span>}
            </div>
            <div className="stack" style={{ gap: 14, paddingBottom: 6, minWidth: 0 }}>
              <p className="t-cap" style={{ color: "#F5F2EC" }}>
                Where to watch online in India
              </p>
              <h1 className="t-display">
                {m.title} {y && <span className="yr">({y})</span>}
              </h1>
              <div className="mv-meta">
                {rel.certification && <span className="cert">{rel.certification}</span>}
                {m.runtime ? <span>{runtime(m.runtime)}</span> : null}
                {m.genres.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{m.genres.slice(0, 3).map((g) => g.name).join(", ")}</span>
                  </>
                )}
                {languages.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{languages.slice(0, 3).join(", ")}</span>
                  </>
                )}
              </div>
              <div className="row wrap-items" style={{ gap: 10 }}>
                {m.vote_average > 0 && (
                  <span className="rate">
                    <StarIcon size={13} />
                    TMDB {m.vote_average.toFixed(1)}
                  </span>
                )}
                {where.length > 0 ? (
                  <span className="tag ok" style={{ background: "rgba(63,207,142,.2)", color: "#7BE8B4" }}>
                    Streaming on {where[0]}
                  </span>
                ) : (
                  <span className="tag warn">Not streaming in India yet</span>
                )}
              </div>
              <div className="row hero-actions" style={{ gap: 10, marginTop: 6 }}>
                {best && (
                  <a
                    className="btn btn-pri btn-lg"
                    href={watchUrl(best.provider_name, m.title, region?.link ?? "")}
                    target="_blank"
                    rel="noopener nofollow"
                  >
                    <PlayIcon size={18} />
                    Watch on {providerLabel(best.provider_name)}
                  </a>
                )}
                <Link className="btn btn-sec btn-lg on-dark" href="/login">
                  <BookmarkIcon size={18} />
                  Add to watchlist
                </Link>
              </div>
            </div>
          </div>
          <div className="mv-actions-m">
            <Link className="btn btn-sec" href="/login">
              <BookmarkIcon size={18} />
              Watchlist
            </Link>
            {trailer && (
              <a className="btn btn-sec" href="#trailer">
                <PlayIcon size={16} />
                Trailer
              </a>
            )}
          </div>
        </div>
      </div>

      <main className="wrap mv-main">
        <div className="mv-col">
          {/* The answer to "kahan dekhe?" — must stay first on mobile. */}
          <WhereToWatch title={m.title} region={region} />

          <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />
          <AdSlot w={320} h={100} label="320×100 · after where-to-watch" className="mobile-only" />

          {m.overview && (
            <section className="stack" style={{ gap: 12 }}>
              <h2 className="t-h2">Story</h2>
              <p className="t-body" style={{ maxWidth: 760 }}>
                {m.overview}
              </p>
              <div className="row wrap-items" style={{ gap: 8 }}>
                {m.genres.map((g) => (
                  <Link key={g.id} className="pill sm" href={`/genre/${g.id}-${g.name.toLowerCase().replace(/\W+/g, "-")}`}>
                    {g.name}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {trailer && (
            <section id="trailer" className="stack" style={{ gap: 14, scrollMarginTop: 80 }}>
              <h2 className="t-h2">Trailer</h2>
              <Trailer youtubeKey={trailer.key} title={m.title} />
            </section>
          )}

          {cast.length > 0 && (
            <section>
              <div className="sec-h">
                <h2 className="t-h2">Cast &amp; crew</h2>
              </div>
              <div className="rail cast" style={{ gap: 12 }}>
                {[...crew.map((c) => ({ id: c.id, name: c.name, role: c.job, profile_path: c.profile_path })),
                  ...cast.map((c) => ({ id: c.id, name: c.name, role: c.character, profile_path: c.profile_path }))].map((p, i) => {
                  const photo = img(p.profile_path, "w185");
                  return (
                    <Link key={`${p.id}-${i}`} href={`/person/${p.id}`}>
                      <span className="avatar">
                        {photo ? <Image src={photo} alt="" fill sizes="96px" /> : initials(p.name)}
                      </span>
                      <span className="nm">{p.name}</span>
                      {p.role && <span className="rl">{p.role}</span>}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {similar.length > 0 && (
            <section>
              <div className="sec-h">
                <h2 className="t-h2">If you liked {m.title}</h2>
              </div>
              <div className="rail">
                {similar.map((s) => (
                  <TitleCard key={s.id} movie={s} width={170} />
                ))}
              </div>
            </section>
          )}

          <section className="faq">
            <h2 className="t-h2" style={{ marginBottom: 8 }}>
              Questions about {m.title}
            </h2>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </section>
        </div>

        <aside className="mv-side" aria-label="Details">
          <div className="panel" style={{ padding: "18px 20px" }}>
            <h2 className="t-h3" style={{ marginBottom: 6 }}>
              Quick facts
            </h2>
            <dl className="facts" style={{ margin: 0 }}>
              {[
                ["Director", director?.name],
                ["Original language", languageName(m.original_language)],
                ["Theatrical release", formatDate(rel.theatrical)],
                ["OTT release", rel.digital ? formatDate(rel.digital) : undefined],
                ["Runtime", runtime(m.runtime)],
                ["Certificate", rel.certification ? `${rel.certification} (CBFC)` : undefined],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <AdSlot w={300} h={250} label="300×250 sidebar" />
          <div className="panel stack" style={{ padding: 20, gap: 12 }}>
            <span className="row" style={{ gap: 10 }}>
              <BellIcon />
              <h2 className="t-h3">Price-drop &amp; leaving alerts</h2>
            </span>
            <p className="mu t-small">Get told when {m.title} becomes free, cheaper to rent, or arrives on a new platform.</p>
            <button className="btn btn-sec" disabled title="Coming soon">
              Notify me · coming soon
            </button>
          </div>
          <div className="sticky">
            <AdSlot w={300} h={600} label="300×600 sticky sidebar" />
          </div>
        </aside>
      </main>
    </>
  );
}

// ---- helpers ----------------------------------------------------------------

function listJoin(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function slugLang(code: string) {
  return languageName(code).toLowerCase().replace(/\W+/g, "-");
}

type Faq = { q: string; a: string };

/** FAQs written from the real data, so every answer is true for this movie. */
function buildFaqs(m: MovieDetails, where: string[], groups: ReturnType<typeof groupOffers>, digital: string): Faq[] {
  const t = m.title;
  const rentBuy = groups
    .filter((g) => g.kind === "rent" || g.kind === "buy")
    .flatMap((g) => g.providers.map((p) => providerLabel(p.provider_name)));
  const uniqRentBuy = [...new Set(rentBuy)];
  const faqs: Faq[] = [];

  faqs.push({
    q: `Where can I watch ${t} online in India?`,
    a: where.length
      ? `${t} is available to stream in India on ${listJoin(where)}.${uniqRentBuy.length ? ` You can also rent or buy it on ${listJoin(uniqRentBuy)}.` : ""}`
      : uniqRentBuy.length
        ? `${t} isn't included with any subscription in India right now, but you can rent or buy it on ${listJoin(uniqRentBuy)}.`
        : `${t} isn't available on any streaming platform in India right now.`,
  });

  faqs.push({
    q: `Is ${t} on Netflix?`,
    a: where.some((w) => w.toLowerCase().includes("netflix"))
      ? `Yes, ${t} is streaming on Netflix in India.`
      : `No, ${t} is not on Netflix in India right now.${where.length ? ` It's streaming on ${listJoin(where)}.` : ""}`,
  });

  if (digital) {
    faqs.push({ q: `When did ${t} release on OTT?`, a: `${t} released digitally in India on ${formatDate(digital)}.` });
  }

  const langs = m.spoken_languages.map((l) => l.english_name).filter(Boolean);
  if (langs.length) {
    faqs.push({
      q: `What language is ${t} in?`,
      a: `${t} was originally made in ${languageName(m.original_language)}.${langs.length > 1 ? ` Languages spoken in the film: ${listJoin(langs)}.` : ""} Dubbed audio depends on the platform.`,
    });
  }
  return faqs;
}

function movieJsonLd(m: MovieDetails, director: string | undefined, faqs: Faq[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Movie",
      name: m.title,
      datePublished: m.release_date || undefined,
      image: img(m.poster_path, "w500") ?? undefined,
      description: m.overview || undefined,
      genre: m.genres.map((g) => g.name),
      director: director ? { "@type": "Person", name: director } : undefined,
      actor: m.credits.cast.slice(0, 5).map((c) => ({ "@type": "Person", name: c.name })),
      aggregateRating:
        m.vote_count && m.vote_count > 0
          ? { "@type": "AggregateRating", ratingValue: m.vote_average.toFixed(1), bestRating: "10", ratingCount: m.vote_count }
          : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}

function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
