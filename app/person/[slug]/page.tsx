import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { TitleCard } from "@/components/TitleCard";
import { age, formatDate, initials, isTv, listJoin, parseIdFromSlug, personHref, titleHref, titleName, year } from "@/lib/format";
import { credits, knownFor, splitByKind, type Credit } from "@/lib/people";
import { getPerson, img, TmdbError } from "@/lib/tmdb";
import type { PersonDetails } from "@/lib/types";

// Rebuild each person page in the background at most every 12 hours.
export const revalidate = 43200;

// No pages are pre-built; each person page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// One TMDB call per request, shared by generateMetadata and the page.
const load = cache(async (slug: string): Promise<PersonDetails> => {
  const id = parseIdFromSlug(slug);
  if (!id) notFound();
  try {
    return await getPerson(id);
  } catch (e) {
    if (e instanceof TmdbError && e.status === 404) notFound();
    throw e;
  }
});

/** "Actor", "Director" … from TMDB's department. */
function roleWord(dept: string | null) {
  const words: Record<string, string> = {
    Acting: "Actor",
    Directing: "Director",
    Writing: "Writer",
    Production: "Producer",
    Sound: "Music composer",
    Camera: "Cinematographer",
    Editing: "Editor",
  };
  return dept ? (words[dept] ?? dept) : "";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  const top = knownFor(p, credits(p), 3).map((c) => titleName(c.item));
  const role = roleWord(p.known_for_department);
  const title = `${p.name} movies & web series — where to watch in India`;
  const description = `${p.name}${role ? `, ${role.toLowerCase()}` : ""}${top.length ? `, known for ${listJoin(top)}` : ""}. See every ${p.name} movie and series and where to stream them in India.`;
  const photo = img(p.profile_path, "h632");
  return {
    title,
    description,
    alternates: { canonical: personHref(p) },
    openGraph: { title, description, images: photo ? [photo] : undefined, type: "profile" },
  };
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);

  // Old links (/person/123) and changed names: send to the canonical URL.
  const canonical = personHref(p);
  if (`/person/${slug}` !== canonical) permanentRedirect(canonical);

  const all = credits(p);
  const famous = knownFor(p, all);
  const { movies, shows } = splitByKind(all);
  const role = roleWord(p.known_for_department);
  const photo = img(p.profile_path, "h632");
  const bio = p.biography.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const years = p.birthday ? age(p.birthday, p.deathday) : null;
  const aka = p.also_known_as.filter((n) => /^[\p{Script=Latin}\s.'-]+$/u.test(n) && n !== p.name).slice(0, 3);

  return (
    <>
      <JsonLd data={personJsonLd(p, role, famous)} />

      <div className="backdrop">
        <div className="wrap mv-hero">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page" style={{ color: "#fff" }}>
              {p.name}
            </span>
          </nav>
          <div className="mv-hero-grid">
            <div className="poster">
              {photo ? <Image src={photo} alt={p.name} fill priority sizes="240px" /> : <span className="pt">{initials(p.name)}</span>}
            </div>
            <div className="stack" style={{ gap: 14, paddingBottom: 6, minWidth: 0 }}>
              {role && (
                <p className="t-cap" style={{ color: "#F5F2EC" }}>
                  {role}
                </p>
              )}
              <h1 className="t-display">{p.name}</h1>
              <div className="mv-meta">
                {p.birthday && (
                  <span>
                    {p.deathday ? `${formatDate(p.birthday)} – ${formatDate(p.deathday)}` : `Born ${formatDate(p.birthday)}`}
                    {years !== null && ` (${p.deathday ? "aged " : "age "}${years})`}
                  </span>
                )}
                {p.place_of_birth && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{p.place_of_birth}</span>
                  </>
                )}
              </div>
              <div className="row wrap-items" style={{ gap: 10 }}>
                {movies.length > 0 && <span className="tag">{movies.length} movies</span>}
                {shows.length > 0 && <span className="tag">{shows.length} shows</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="wrap mv-main">
        <div className="mv-col">
          {famous.length > 0 && (
            <section>
              <div className="sec-h">
                <h2 className="t-h2">Known for</h2>
              </div>
              <div className="rail">
                {famous.map((c, i) => (
                  <TitleCard key={`${isTv(c.item) ? "t" : "m"}${c.item.id}`} item={c.item} width={170} priority={i < 4} />
                ))}
              </div>
            </section>
          )}

          <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />
          <AdSlot w={320} h={100} label="320×100 · after known for" className="mobile-only" />

          {bio.length > 0 && (
            <section className="stack bio" style={{ gap: 12 }}>
              <h2 className="t-h2">Biography</h2>
              {bio.slice(0, 2).map((para, i) => (
                <p key={i} className="t-body" style={{ maxWidth: 760 }}>
                  {para}
                </p>
              ))}
              {bio.length > 2 && (
                <details>
                  <summary className="more" style={{ cursor: "pointer", color: "var(--ac-ink)" }}>
                    Read full biography
                  </summary>
                  <div style={{ marginTop: 12 }}>
                    {bio.slice(2).map((para, i) => (
                      <p key={i} className="t-body" style={{ maxWidth: 760, marginTop: i ? 12 : 0 }}>
                        {para}
                      </p>
                    ))}
                  </div>
                </details>
              )}
            </section>
          )}

          <Filmography title="Movies" rows={movies} />
          <Filmography title="TV shows & web series" rows={shows} />
        </div>

        <aside className="mv-side" aria-label="Details">
          <div className="panel" style={{ padding: "18px 20px" }}>
            <h2 className="t-h3" style={{ marginBottom: 6 }}>
              Quick facts
            </h2>
            <dl className="facts" style={{ margin: 0 }}>
              {[
                ["Known for", role || undefined],
                ["Born", p.birthday ? formatDate(p.birthday) : undefined],
                ["Died", p.deathday ? formatDate(p.deathday) : undefined],
                ["Birthplace", p.place_of_birth ?? undefined],
                ["Also known as", aka.length ? aka.join(", ") : undefined],
                ["Movies", movies.length ? String(movies.length) : undefined],
                ["TV shows", shows.length ? String(shows.length) : undefined],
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
          <div className="sticky">
            <AdSlot w={300} h={600} label="300×600 sticky sidebar" />
          </div>
        </aside>
      </main>
    </>
  );
}

/** Every title, newest first: year, title (links to where to watch it), role. */
function Filmography({ title, rows }: { title: string; rows: Credit[] }) {
  if (rows.length === 0) return null;
  return (
    <section>
      <div className="sec-h">
        <h2 className="t-h2">
          {title} <span className="mu">({rows.length})</span>
        </h2>
      </div>
      <div className="filmo">
        {rows.map((c) => (
          <div key={`${isTv(c.item) ? "t" : "m"}${c.item.id}`} className="filmo-row">
            <span className="yr">{year(c.date) || "TBA"}</span>
            <span>
              <Link href={titleHref(c.item)}>{titleName(c.item)}</Link>
              {c.roles.length > 0 && <span className="rl"> · {c.roles.join(", ")}</span>}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function personJsonLd(p: PersonDetails, role: string, famous: Credit[]) {
  const x = p.external_ids;
  const sameAs = [
    x.imdb_id && `https://www.imdb.com/name/${x.imdb_id}/`,
    x.wikidata_id && `https://www.wikidata.org/wiki/${x.wikidata_id}`,
    x.instagram_id && `https://www.instagram.com/${x.instagram_id}/`,
    x.twitter_id && `https://x.com/${x.twitter_id}`,
  ].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    image: img(p.profile_path, "h632") ?? undefined,
    description: p.biography ? p.biography.slice(0, 300) : undefined,
    birthDate: p.birthday ?? undefined,
    deathDate: p.deathday ?? undefined,
    birthPlace: p.place_of_birth ?? undefined,
    jobTitle: role || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    subjectOf: famous.slice(0, 5).map((c) => ({ "@type": isTv(c.item) ? "TVSeries" : "Movie", name: titleName(c.item) })),
  };
}
