import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface PaperAuthor {
  name: string;
  orcid: string | null;
  openalex_author_id: string | null;
}

export interface PaperImplementation {
  impl_id: string;
  paper_id: string;
  tool_id: string | null;
  repo_url: string;
  is_official: boolean;
  framework: string | null;
  commit_sha: string | null;
  license_spdx: string | null;
  stars?: number | null;
  stars_delta?: number | null;
}

export interface PaperEvaluation {
  eval_id: string;
  paper_id: string;
  impl_id: string | null;
  task_id: string;
  dataset_id: string;
  metric_name: string;
  metric_value: number | null;
  metric_unit: string | null;
  split: string | null;
  schema_target: string | null;
  hardware_runtime: string | null;
  verification_tier: 'author_reported' | 'reproduced' | 'container_verified';
  pub_date: string | null;
  verified_date: string | null;
  eval_commit: string | null;
  paper_title?: string;
  paper_doi?: string | null;
  paper_arxiv_id?: string | null;
}

export interface PaperRecord {
  paper_id: string;
  doi: string | null;
  arxiv_id: string | null;
  openalex_id: string | null;
  title: string;
  venue: string | null;
  year: number | null;
  pub_date: string | null;
  oa_status: string | null;
  summary_1s: string;
  authors: PaperAuthor[];
  tool_ids: string[];
  dataset_ids: string[];
  task_ids: string[];
  method_ids: string[];
  implementations: PaperImplementation[];
  evaluations: PaperEvaluation[];
  trending_score: number;
}

export interface BenchmarkTask {
  task_id: string;
  name: string;
  category: string;
  definition: string;
  primary_metric: string;
  metric_direction: 'max' | 'min';
  evaluations: PaperEvaluation[];
}

export interface DatasetRecord {
  dataset_id: string;
  name: string;
  doi: string | null;
  repo_url: string;
  license_spdx: string;
  modality: string;
  schema_target: string | null;
  sample_ids: string[];
  catalog_id?: string | null;
}

export interface PapersFeed {
  schema_version: number;
  generated_at: string;
  license: string;
  count: number;
  papers: PaperRecord[];
}

export interface BenchmarksFeed {
  schema_version: number;
  generated_at: string;
  license: string;
  count: number;
  tasks: BenchmarkTask[];
}

export interface DatasetsFeed {
  schema_version: number;
  generated_at: string;
  license: string;
  count: number;
  datasets: DatasetRecord[];
}

const syncedDir = resolve(process.cwd(), 'src/synced');

export function loadPapers(): PapersFeed {
  return JSON.parse(readFileSync(resolve(syncedDir, 'papers.json'), 'utf-8')) as PapersFeed;
}

export function loadBenchmarks(): BenchmarksFeed {
  return JSON.parse(readFileSync(resolve(syncedDir, 'benchmarks.json'), 'utf-8')) as BenchmarksFeed;
}

export function loadDatasets(): DatasetsFeed {
  return JSON.parse(readFileSync(resolve(syncedDir, 'datasets.json'), 'utf-8')) as DatasetsFeed;
}

export function papersForTool(toolId: string): PaperRecord[] {
  const { papers } = loadPapers();
  return papers.filter(
    (p) =>
      p.tool_ids.includes(toolId) ||
      p.implementations.some((impl) => impl.tool_id === toolId)
  );
}
