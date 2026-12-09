import { groupOffers, providerLabel, watchUrl, type OfferKind } from "@/lib/providers";
import type { RegionProviders } from "@/lib/types";
import { BagIcon, ExternalIcon, GiftIcon, PlayIcon, TicketIcon, TvIcon } from "./icons";
import { ProviderChip } from "./ProviderChip";
import { ShowMore } from "./ShowMore";

const GROUP_ICON: Record<OfferKind, React.ReactNode> = {
  stream: <TvIcon size={14} />,
  free: <GiftIcon size={14} />,
  rent: <TicketIcon size={14} />,
  buy: <BagIcon size={14} />,
};

const PRICE_LABEL: Record<OfferKind, string> = {
  stream: "Included",
  free: "Free",
  rent: "Rent",
  buy: "Buy",
};

const EMPTY: Record<OfferKind, string> = {
  stream: "Not on any subscription service in India right now.",
  free: "Not free with ads anywhere yet.",
  rent: "Not available to rent in India.",
  buy: "Not available to buy in India.",
};

export function WhereToWatch({
  title,
  region,
  heading,
  kind = "movie",
}: {
  title: string;
  region: RegionProviders | undefined;
  /** Replaces the default "Where to watch {title} in India" heading (e.g. for one season). */
  heading?: string;
  kind?: "movie" | "tv";
}) {
  const groups = groupOffers(region);
  const fallback = region?.link ?? "https://www.themoviedb.org";
  const nothing = groups.every((g) => g.providers.length === 0);
  const [stream, free, rent, buy] = groups;
  const rentBuyCount = rent!.providers.length + buy!.providers.length;
  let bestUsed = false;

  function renderGroup(g: (typeof groups)[number]) {
    return (
      <div className="wtw-g" key={g.kind}>
        <p className="t-cap row" style={{ gap: 6 }}>
          {GROUP_ICON[g.kind]}
          {g.label}
        </p>
        {g.providers.length === 0 ? (
          <div className="wtw-empty">{EMPTY[g.kind]}</div>
        ) : (
          g.providers.map((p) => {
            // The first streaming or free option is the "best" answer: saffron button.
            const best = !bestUsed && (g.kind === "stream" || g.kind === "free");
            if (best) bestUsed = true;
            const label = providerLabel(p.provider_name);
            return (
              <div key={p.provider_id} className={best ? "wtw-row best" : "wtw-row"}>
                <div className="row grow" style={{ gap: 12 }}>
                  <ProviderChip name={p.provider_name} large />
                  <span className="grow" />
                  <span className="price">{PRICE_LABEL[g.kind]}</span>
                </div>
                <a
                  className={best ? "btn btn-pri" : "btn btn-sec"}
                  href={watchUrl(p.provider_name, title, fallback)}
                  target="_blank"
                  rel="noopener nofollow"
                >
                  <PlayIcon size={16} />
                  Watch on {label}
                  <ExternalIcon size={14} />
                </a>
              </div>
            );
          })
        )}
      </div>
    );
  }

  return (
    <section className="wtw" aria-labelledby="wtw-h" style={{ padding: 22, display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="row" style={{ gap: 10, justifyContent: "space-between" }}>
        <h2 id="wtw-h" className="t-h3">
          {heading ?? `Where to watch ${title} in India`}
        </h2>
        <span className="mu" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
          Data: JustWatch
        </span>
      </div>

      {nothing ? (
        <div className="wtw-empty">
          {kind === "tv"
            ? `${heading ? "This season" : title} isn’t streaming, renting or selling on any platform in India yet.`
            : `${title} isn’t streaming, renting or selling on any platform in India yet. If it’s still in theatres, it usually reaches OTT a few weeks after release.`}
        </div>
      ) : (
        <>
          {renderGroup(stream!)}
          {free!.providers.length > 0 && renderGroup(free!)}
          {rentBuyCount > 0 && (
            <ShowMore label={`Show rent & buy (${rentBuyCount})`}>
              {renderGroup(rent!)}
              {renderGroup(buy!)}
            </ShowMore>
          )}
        </>
      )}
    </section>
  );
}
