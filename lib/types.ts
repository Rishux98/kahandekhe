// Shapes of the TMDB responses we actually use. TMDB returns more fields;
// we only type what the app reads.

export type Genre = { id: number; name: string };

export type Provider = {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority: number;
};

/** One entry of /watch/providers/movie (the list of platforms in a country). */
export type WatchProvider = {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority: number;
  display_priorities?: Record<string, number>;
};

export type RegionProviders = {
  link: string;
  flatrate?: Provider[];
  free?: Provider[];
  ads?: Provider[];
  rent?: Provider[];
  buy?: Provider[];
};

export type CastMember = {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
};

export type CrewMember = {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
};

export type Video = {
  key: string;
  site: string;
  type: string;
  official: boolean;
  name: string;
};

export type ReleaseDate = {
  certification: string;
  release_date: string;
  // 1 Premiere, 2 Theatrical (limited), 3 Theatrical, 4 Digital, 5 Physical, 6 TV
  type: number;
  /** Free text; for digital releases it is often the platform, e.g. "Netflix". */
  note?: string;
};

export type MovieSummary = {
  id: number;
  title: string;
  original_title?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average: number;
  vote_count?: number;
  original_language: string;
  overview?: string;
  media_type?: "movie";
};

export type TvSummary = {
  id: number;
  name: string;
  original_name?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  vote_average: number;
  vote_count?: number;
  original_language: string;
  overview?: string;
  origin_country?: string[];
  media_type?: "tv";
};

/** Anything a TitleCard can show. Movies have `title`, shows have `name`. */
export type TitleSummary = MovieSummary | TvSummary;

export type PersonSummary = {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department?: string;
  media_type?: "person";
};

export type MovieDetails = MovieSummary & {
  runtime: number | null;
  genres: Genre[];
  tagline: string | null;
  status: string;
  spoken_languages: { iso_639_1: string; english_name: string; name: string }[];
  origin_country?: string[];
  credits: { cast: CastMember[]; crew: CrewMember[] };
  videos: { results: Video[] };
  release_dates: { results: { iso_3166_1: string; release_dates: ReleaseDate[] }[] };
  "watch/providers": { results: Record<string, RegionProviders | undefined> };
  recommendations: { results: MovieSummary[] };
  similar: { results: MovieSummary[] };
};

export type SeasonSummary = {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
  overview?: string;
  vote_average?: number;
};

export type EpisodeSummary = {
  id: number;
  name: string;
  air_date: string | null;
  episode_number: number;
  season_number: number;
  runtime: number | null;
  episode_type?: string;
};

export type AggregateCastMember = {
  id: number;
  name: string;
  profile_path: string | null;
  roles: { character: string; episode_count: number }[];
  total_episode_count: number;
  order: number;
};

export type TvDetails = TvSummary & {
  genres: Genre[];
  tagline: string | null;
  // "Returning Series" | "Ended" | "Canceled" | "In Production" | "Planned" | "Pilot"
  status: string;
  in_production: boolean;
  number_of_seasons: number;
  number_of_episodes: number;
  episode_run_time: number[];
  last_air_date: string | null;
  last_episode_to_air: EpisodeSummary | null;
  next_episode_to_air: EpisodeSummary | null;
  created_by: { id: number; name: string; profile_path: string | null }[];
  networks: { id: number; name: string; logo_path: string | null }[];
  spoken_languages: { iso_639_1: string; english_name: string; name: string }[];
  seasons: SeasonSummary[];
  aggregate_credits: { cast: AggregateCastMember[] };
  videos: { results: Video[] };
  content_ratings: { results: { iso_3166_1: string; rating: string }[] };
  "watch/providers": { results: Record<string, RegionProviders | undefined> };
  recommendations: { results: TvSummary[] };
  similar: { results: TvSummary[] };
};

/** /tv/{id}/season/{n}/watch/providers */
export type SeasonProviders = { id: number; results: Record<string, RegionProviders | undefined> };

/** One entry of a person's combined_credits: a movie or show, plus their part in it. */
type CreditPart = { genre_ids?: number[]; character?: string; job?: string; department?: string };
export type PersonCredit =
  | (MovieSummary & CreditPart & { media_type: "movie" })
  | (TvSummary & CreditPart & { media_type: "tv"; episode_count?: number });

export type PersonDetails = {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string | null;
  also_known_as: string[];
  profile_path: string | null;
  combined_credits: { cast: PersonCredit[]; crew: PersonCredit[] };
  external_ids: {
    imdb_id: string | null;
    wikidata_id: string | null;
    instagram_id: string | null;
    twitter_id: string | null;
    facebook_id: string | null;
  };
};

/** A movie with just its release dates and India availability (for "coming to OTT"). */
export type MovieOtt = MovieSummary & {
  release_dates: MovieDetails["release_dates"];
  "watch/providers": { results: Record<string, RegionProviders | undefined> };
};

/** A show with just its next episode and availability (for "coming to OTT"). */
export type TvNext = TvSummary & {
  next_episode_to_air: EpisodeSummary | null;
  "watch/providers": { results: Record<string, RegionProviders | undefined> };
};

export type Paged<T> = { page: number; results: T[]; total_pages: number; total_results: number };

export type SearchResult = (MovieSummary & { media_type: "movie" }) |
  (TvSummary & { media_type: "tv" }) |
  (PersonSummary & { media_type: "person" });
