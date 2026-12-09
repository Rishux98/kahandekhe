// Shapes of the TMDB responses we actually use. TMDB returns more fields;
// we only type what the app reads.

export type Genre = { id: number; name: string };

export type Provider = {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority: number;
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
  poster_path: string | null;
  first_air_date?: string;
  vote_average: number;
  original_language: string;
  media_type?: "tv";
};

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

export type Paged<T> = { page: number; results: T[]; total_pages: number; total_results: number };

export type SearchResult = (MovieSummary & { media_type: "movie" }) |
  (TvSummary & { media_type: "tv" }) |
  (PersonSummary & { media_type: "person" });
