import demosData from '../data/demos.json';

export interface LabDemo {
  slug: string;
  tool_id: string;
  tool_name: string;
  package: string;
  license: string;
  status: 'passed' | 'issue_found';
  title: string;
  summary: string;
  tested_functions: string[];
  output: Record<string, unknown>;
  note: string;
}

export function loadDemos(): {
  verified_at: string;
  python_version: string;
  pytest_summary: string;
  demos: LabDemo[];
} {
  return {
    verified_at: demosData.verified_at ?? '',
    python_version: demosData.python_version ?? '',
    pytest_summary: demosData.pytest_summary ?? '',
    demos: (demosData.demos ?? []) as LabDemo[],
  };
}

export function demosForTool(toolId: string): LabDemo[] {
  return loadDemos().demos.filter((d) => d.tool_id === toolId);
}
