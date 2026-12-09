import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { BellIcon, BookmarkIcon, PlayIcon, StarIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { SeasonProvider, SeasonTrailer, SeasonWhereToWatch, type SeasonOffer } from "@/components/SeasonPicker";
import { TitleCard } from "@/components/TitleCard";
import {
  formatDate,
  indiaTvRating,
  initials,
  languageName,
  listJoin,
  parseIdFromSlug,
  personHref,
  pickTrailer,
  runtime,
  slugLang,
  tvHref,
  tvStatus,
  year,
  type TvStatus,
} from "@/lib/format";
import { genreHref } from "@/lib/genres";
import { groupOffers, providerLabel, streamingNames, watchUrl } from "@/lib/providers";
import { getTv, getTvSeasonProviders, getTvSeasonVideos, img, REGION, TmdbError } from "@/lib/tmdb";
import type { EpisodeSummary, TvDetails } from "@/lib/types";

// Rebuild each show page in the background at most every 12 hours.
export const revalidate = 43200;

// No pages are pre-built; each show page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// Per-season lookups are one TMDB call each; long-running soaps keep only their latest seasons.
const MAX_SEASONS = 30;

// One TMDB call per request, shared by generateMetadata and the page.
const load = cache(async (slug: string): Promise<TvDetails> => {
  const id = parseIdFromSlug(slug);
  if (!id) notFound();
  try {
    return await getTv(id);
  } catch (e) {
    if (e instanceof TmdbError && e.status === 404) notFound();
    throw e;
  }
});

/** Regular seasons that have aired (no "Specials", nothing announced but not out). */
function airedSeasons(t: TvDetails) {
  const today = new Date().toISOString().slice(0, 10);
  return t.seasons
    .filter((s) => s.season_number > 0 && s.episode_count > 0 && s.air_date && s.air_date <= today)
    .sort((a, b) => a.season_number - b.season_number);
}

/**
 * India availability and the trailer for each aired season. A failed availability
 * lookup leaves that season out; a failed trailer lookup just means no season trailer.
 */
async function loadSeasonOffers(t: TvDetails): Promise<SeasonOffer[]> {
  const seasons = airedSeasons(t).slice(-MAX_SEASONS);
  const offers = await Promise.all(
    seasons.map(async (s): Promise<SeasonOffer | null> => {
      const [providers, videos] = await Promise.all([
        getTvSeasonProviders(t.id, s.season_number).catch((e) => {
          console.error(e);
          return null;
        }),
        getTvSeasonVideos(t.id, s.season_number).catch(() => ({ results: [] })),
      ]);
      if (!providers) return null;
      return {
        number: s.season_number,
        name: seasonName(s.season_number, s.name),
        region: providers.results[REGION],
        trailer: pickTrailer(videos.results, { teasers: true })?.key ?? null,
      };
    }),
  );
  return offers.filter((o): o is SeasonOffer => o !== null);
}

/** TMDB sometimes names seasons ("Book One"); the picker reads better with "Season 1". */
function seasonName(n: number, name: string) {
  return /^season \d+$/i.test(name) ? name : `Season ${n}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await load(slug);
  const where = streamingNames(t["watch/providers"].results[REGION]);
  const y = year(t.first_air_date);
  const title = `Where to watch ${t.name}${y ? ` (${y})` : ""} online in India — all seasons`;
  const seasons = t.number_of_seasons ? `${t.number_of_seasons} season${t.number_of_seasons > 1 ? "s" : ""}` : "";
  const description = where.length
    ? `${t.name} is streaming on ${listJoin(where)} in India. See where to watch every season${seasons ? ` (${seasons})` : ""}, plus cast, trailer and episodes.`
    : `Find out where to watch ${t.name} online in India — every season, streaming, rent and buy options, cast and trailer.`;
  const poster = img(t.poster_path, "w500");
  return {
    title,
    description,
    alternates: { canonical: tvHref(t) },
    openGraph: { title, description, images: poster ? [poster] : undefined, type: "video.tv_show" },
  };
}

export default async function TvPage({ params }: Props) {
  const { slug } = await params;
  const t = await load(slug);

  // Old or wrong slug (e.g. name changed on TMDB): send to the canonical URL.
  const canonical = tvHref(t);
  if (`/tv/${slug}` !== canonical) permanentRedirect(canonical);

  const seasonOffers = await loadSeasonOffers(t);
  const region = t["watch/providers"].results[REGION];
  const groups = groupOffers(region);
  const best = groups.find((g) => (g.kind === "stream" || g.kind === "free") && g.providers.length)?.providers[0];
  const where = streamingNames(region);
  const status = tvStatus(t);
  const rating = indiaTvRating(t);
  const seasons = airedSeasons(t);
  const upcoming = t.seasons.filter((s) => s.season_number > 0 && !seasons.includes(s));
  const cast = t.aggregate_credits.cast.slice(0, 15);
  const trailer = pickTrailer(t.videos.results);
  const hasTrailer = Boolean(trailer || seasonOffers.some((s) => s.trailer));
  const similar = (t.recommendations.results.length ? t.recommendations.results : t.similar.results).slice(0, 12);
  const languages = t.spoken_languages.map((l) => l.english_name).filter(Boolean);
  const backdrop = img(t.backdrop_path, "w1280");
  const poster = img(t.poster_path, "w500");
  const y = year(t.first_air_date);
  const episodeLength = t.episode_run_time[0] ?? t.last_episode_to_air?.runtime ?? null;
  const faqs = buildFaqs(t, where, groups, status, seasonOffers);

  return (
    <>
      <JsonLd data={tvJsonLd(t, rating, status, faqs)} />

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
            <Link href="/tv">TV Shows</Link>
            <span aria-hidden="true">›</span>
            <Link href={`/language/${slugLang(t.original_language)}`}>{languageName(t.original_language)}</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page" style={{ color: "#fff" }}>
              {t.name}
            </span>
          </nav>

          <div className="mv-hero-grid">
            <div className="poster">
              {poster ? <Image src={poster} alt={`${t.name} poster`} fill priority sizes="240px" /> : <span className="pt">{t.name}</span>}
            </div>
            <div className="stack" style={{ gap: 14, paddingBottom: 6, minWidth: 0 }}>
              <p className="t-cap" style={{ color: "#F5F2EC" }}>
                Where to watch online in India
              </p>
              <h1 className="t-display">
                {t.name} {y && <span className="yr">({y})</span>}
              </h1>
              <div className="mv-meta">
                {rating && <span className="cert">{rating}</span>}
                {t.number_of_seasons > 0 && (
                  <span>
                    {t.number_of_seasons} season{t.number_of_seasons > 1 ? "s" : ""}
                    {t.number_of_episodes ? ` · ${t.number_of_episodes} episodes` : ""}
                  </span>
                )}
                {t.genres.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t.genres.slice(0, 3).map((g) => g.name).join(", ")}</span>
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
                {t.vote_average > 0 && (
                  <span className="rate">
                    <StarIcon size={13} />
                    TMDB {t.vote_average.toFixed(1)}
                  </span>
                )}
                <span className="tag" style={{ background: "rgba(255,255,255,.14)", color: "#fff" }}>
                  {status.label}
                </span>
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
                    href={watchUrl(best.provider_name, t.name, region?.link ?? "")}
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
            {hasTrailer && (
              <a className="btn btn-sec" href="#trailer">
                <PlayIcon size={16} />
                Trailer
              </a>
            )}
          </div>
        </div>
      </div>

      <main className="wrap mv-main">
        {/* The season picked above "where to watch" also switches the trailer below. */}
        <SeasonProvider seasons={seasonOffers}>
          <div className="mv-col">
            {/* The answer to "kahan dekhe?" — must stay first on mobile. */}
            <SeasonWhereToWatch title={t.name} region={region} />

            <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />
            <AdSlot w={320} h={100} label="320×100 · after where-to-watch" className="mobile-only" />

            {t.overview && (
              <section className="stack" style={{ gap: 12 }}>
                <h2 className="t-h2">Story</h2>
                <p className="t-body" style={{ maxWidth: 760 }}>
                  {t.overview}
                </p>
                <div className="row wrap-items" style={{ gap: 8 }}>
                  {t.genres.map((g) => (
                    <Link key={g.id} className="pill sm" href={genreHref(g.name)}>
                      {g.name}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(seasons.length > 0 || t.next_episode_to_air) && (
              <section className="stack" style={{ gap: 14 }}>
                <h2 className="t-h2">Seasons &amp; episodes</h2>
                <EpisodeNews t={t} status={status} />
                <div className="season-list">
                  {[...seasons, ...upcoming].map((s) => {
                    const sp = img(s.poster_path, "w92");
                    const aired = seasons.includes(s);
                    return (
                      <div key={s.id} className="season-row">
                        <div className="poster">
                          {sp ? <Image src={sp} alt="" fill sizes="56px" /> : <span className="pt">S{s.season_number}</span>}
                        </div>
                        <div className="stack" style={{ gap: 2, minWidth: 0 }}>
                          <span style={{ fontWeight: 600 }}>{seasonName(s.season_number, s.name)}</span>
                          <span className="mu t-small">
                            {aired
                              ? [year(s.air_date), `${s.episode_count} episode${s.episode_count === 1 ? "" : "s"}`].filter(Boolean).join(" · ")
                              : s.air_date
                                ? `Coming ${formatDate(s.air_date)}`
                                : "Announced"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <SeasonTrailer title={t.name} showTrailer={trailer?.key ?? null} />

            {(cast.length > 0 || t.created_by.length > 0) && (
              <section>
                <div className="sec-h">
                  <h2 className="t-h2">Cast &amp; crew</h2>
                </div>
                <div className="rail cast" style={{ gap: 12 }}>
                  {[
                    ...t.created_by.slice(0, 2).map((c) => ({ id: c.id, name: c.name, role: "Creator", profile_path: c.profile_path })),
                    ...cast.map((c) => ({
                      id: c.id,
                      name: c.name,
                      role: c.roles[0]?.character ?? "",
                      profile_path: c.profile_path,
                    })),
                  ].map((p, i) => {
                    const photo = img(p.profile_path, "w185");
                    return (
                      <Link key={`${p.id}-${i}`} href={personHref(p)}>
                        <span className="avatar">{photo ? <Image src={photo} alt="" fill sizes="96px" /> : initials(p.name)}</span>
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
                  <h2 className="t-h2">If you liked {t.name}</h2>
                </div>
                <div className="rail">
                  {similar.map((s) => (
                    <TitleCard key={s.id} item={s} width={170} />
                  ))}
                </div>
              </section>
            )}

            <section className="faq">
              <h2 className="t-h2" style={{ marginBottom: 8 }}>
                Questions about {t.name}
              </h2>
              {faqs.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </section>
          </div>
        </SeasonProvider>

        <aside className="mv-side" aria-label="Details">
          <div className="panel" style={{ padding: "18px 20px" }}>
            <h2 className="t-h3" style={{ marginBottom: 6 }}>
              Quick facts
            </h2>
            <dl className="facts" style={{ margin: 0 }}>
              {[
                ["Created by", t.created_by.length ? listJoin(t.created_by.map((c) => c.name)) : undefined],
                ["Network", t.networks.length ? t.networks.map((n) => n.name).join(", ") : undefined],
                ["Status", status.label],
                ["First aired", formatDate(t.first_air_date)],
                [status.ended ? "Last aired" : "Latest episode", formatDate(t.last_air_date)],
                ["Next episode", t.next_episode_to_air?.air_date ? formatDate(t.next_episode_to_air.air_date) : undefined],
                ["Seasons", t.number_of_seasons ? String(t.number_of_seasons) : undefined],
                ["Episodes", t.number_of_episodes ? String(t.number_of_episodes) : undefined],
                ["Episode length", runtime(episodeLength)],
                ["Original language", languageName(t.original_language)],
                ["Rating (India)", rating || undefined],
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
              <h2 className="t-h3">New season alerts</h2>
            </span>
            <p className="mu t-small">Get told when a new season of {t.name} drops, or when it moves to another platform.</p>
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

function episodeCode(e: EpisodeSummary) {
  return `S${e.season_number}E${e.episode_number}`;
}

/** Latest and next episode, in one line each. */
function EpisodeNews({ t, status }: { t: TvDetails; status: TvStatus }) {
  const last = t.last_episode_to_air;
  const next = t.next_episode_to_air;
  if (!last && !next) return null;
  return (
    <div className="panel stack" style={{ padding: "14px 18px", gap: 6 }}>
      {next && (
        <p className="t-body">
          <b>Next episode:</b> {episodeCode(next)} “{next.name}”{next.air_date ? ` — ${formatDate(next.air_date)}` : ""}
        </p>
      )}
      {last && (
        <p className={next ? "t-small mu" : "t-body"}>
          <b>{status.ended ? "Final episode" : "Latest episode"}:</b> {episodeCode(last)} “{last.name}”
          {last.air_date ? ` — ${formatDate(last.air_date)}` : ""}
        </p>
      )}
    </div>
  );
}

type Faq = { q: string; a: string };

/** FAQs written from the real data, so every answer is true for this show. */
function buildFaqs(
  t: TvDetails,
  where: string[],
  groups: ReturnType<typeof groupOffers>,
  status: TvStatus,
  seasonOffers: SeasonOffer[],
): Faq[] {
  const n = t.name;
  const rentBuy = [
    ...new Set(
      groups.filter((g) => g.kind === "rent" || g.kind === "buy").flatMap((g) => g.providers.map((p) => providerLabel(p.provider_name))),
    ),
  ];
  const faqs: Faq[] = [];

  faqs.push({
    q: `Where can I watch ${n} online in India?`,
    a: where.length
      ? `${n} is available to stream in India on ${listJoin(where)}.${rentBuy.length ? ` You can also buy episodes or seasons on ${listJoin(rentBuy)}.` : ""}`
      : rentBuy.length
        ? `${n} isn't included with any subscription in India right now, but you can buy it on ${listJoin(rentBuy)}.`
        : `${n} isn't available on any streaming platform in India right now.`,
  });

  faqs.push({
    q: `Is ${n} on Netflix?`,
    a: where.some((w) => w.toLowerCase().includes("netflix"))
      ? `Yes, ${n} is streaming on Netflix in India.`
      : `No, ${n} is not on Netflix in India right now.${where.length ? ` It's streaming on ${listJoin(where)}.` : ""}`,
  });

  if (t.number_of_seasons > 0) {
    const s = `${t.number_of_seasons} season${t.number_of_seasons > 1 ? "s" : ""}`;
    const e = t.number_of_episodes ? ` and ${t.number_of_episodes} episodes` : "";
    const state =
      status.label === "Ended"
        ? " The show has ended."
        : status.label === "Cancelled"
          ? " The show was cancelled."
          : status.label === "Upcoming"
            ? " It hasn't premiered yet."
            : " The show is still running.";
    faqs.push({ q: `How many seasons of ${n} are there?`, a: `${n} has ${s}${e} so far.${state}` });
  }

  const latest = seasonOffers.at(-1);
  if (latest && seasonOffers.length > 1) {
    const names = streamingNames(latest.region);
    faqs.push({
      q: `Where can I watch ${n} ${latest.name}?`,
      a: names.length
        ? `${n} ${latest.name} is streaming in India on ${listJoin(names)}.`
        : `${n} ${latest.name} isn't streaming on any subscription platform in India right now.`,
    });
  }

  const next = t.next_episode_to_air;
  if (next?.air_date) {
    faqs.push({
      q: `When is the next episode of ${n}?`,
      a: `The next episode, “${next.name}” (${episodeCode(next)}), comes out on ${formatDate(next.air_date)}.`,
    });
  } else if (!status.ended && status.label === "Ongoing") {
    faqs.push({
      q: `Is there a new season of ${n} coming?`,
      a: `${n} hasn't ended, but no date for the next season or episode has been announced yet.`,
    });
  }

  const langs = t.spoken_languages.map((l) => l.english_name).filter(Boolean);
  if (langs.length) {
    faqs.push({
      q: `What language is ${n} in?`,
      a: `${n} was originally made in ${languageName(t.original_language)}.${langs.length > 1 ? ` Languages spoken in the show: ${listJoin(langs)}.` : ""} Dubbed audio depends on the platform.`,
    });
  }
  return faqs;
}

function tvJsonLd(t: TvDetails, rating: string, status: TvStatus, faqs: Faq[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "TVSeries",
      name: t.name,
      startDate: t.first_air_date || undefined,
      endDate: status.ended && t.last_air_date ? t.last_air_date : undefined,
      image: img(t.poster_path, "w500") ?? undefined,
      description: t.overview || undefined,
      genre: t.genres.map((g) => g.name),
      inLanguage: t.original_language,
      contentRating: rating || undefined,
      numberOfSeasons: t.number_of_seasons || undefined,
      numberOfEpisodes: t.number_of_episodes || undefined,
      creator: t.created_by.map((c) => ({ "@type": "Person", name: c.name })),
      actor: t.aggregate_credits.cast.slice(0, 5).map((c) => ({ "@type": "Person", name: c.name })),
      containsSeason: airedSeasons(t).map((s) => ({
        "@type": "TVSeason",
        seasonNumber: s.season_number,
        name: seasonName(s.season_number, s.name),
        numberOfEpisodes: s.episode_count,
        startDate: s.air_date || undefined,
      })),
      aggregateRating:
        t.vote_count && t.vote_count > 0
          ? { "@type": "AggregateRating", ratingValue: t.vote_average.toFixed(1), bestRating: "10", ratingCount: t.vote_count }
          : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}
