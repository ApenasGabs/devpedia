export type VerdictLevel = "green" | "yellow" | "red";
export type RadarRing = "adotar" | "testar" | "avaliar" | "evitar";

export interface SommelierEnrichment {
  evaluatedAt: string;
  via: string;
  confidence: "high" | "low";
  repoUrl: string;
  fullName: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  license: string | null;
  pushedAt: string;
  archived: boolean;
  intro: string | null;
  features: string[];
  gettingStarted: { section: string; steps: string[] } | null;
  health: { score: number; hypeFlags: string[]; abandoned: boolean };
  verdict: VerdictLevel;
  verdictReasons: string[];
}

export interface ToolAuthor {
  login: string;
  avatarUrl: string | null;
  url: string | null;
}

export interface Tool {
  number: number;
  slug: string;
  name: string;
  link: string;
  description: string;
  category: string;
  tags: string[];
  alternatives: string[];
  alternativeLinks: { name: string; slug: string | null }[];
  usage: string;
  issueUrl: string | null;
  author?: ToolAuthor | null;
  createdAt: string;
  updatedAt: string;
  votes: { ups: number; downs: number; score: number };
  commentCount: number;
  sommelier: SommelierEnrichment | null;
  categories: string[];
  ecosystems: string[];
  radar: { ring: RadarRing; source: string };
}

export type GraphNodeType = "tool" | "category" | "ecosystem";

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  color: string;
  degree: number;
  slug?: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: "category" | "ecosystem" | "alternative";
}

export interface Catalog {
  generatedAt: string | null;
  repo: string;
  stats: { tools: number; pending: number; categories: number; edges: number };
  tools: Tool[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
}

export interface TaxonomyEntry {
  id: string;
  label: string;
  color: string;
}

export interface Taxonomy {
  categories: TaxonomyEntry[];
  ecosystems: TaxonomyEntry[];
  tags: string[];
  tagGroups?: {
    access: string[];
    format: string[];
  };
  tagRules?: { id: string; rx: string }[];
  radar: (TaxonomyEntry & { id: RadarRing; description: string })[];
}

export type SortOption = "votes" | "health" | "stars" | "recent";

export interface Filters {
  query: string;
  categories: string[];
  ecosystems: string[];
  tags: string[];
  verdicts: VerdictLevel[];
  radarRings: RadarRing[];
  sort: SortOption;
}
