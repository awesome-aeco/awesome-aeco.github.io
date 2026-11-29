import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CatalogData, CatalogEntry } from './data';

/** One compact snapshot per ISO week, written by Awesome-AECO scripts/weekly_snapshot.py. */
export interface WeeklySnapshot {
  week: string; // e.g. "2026-W48"
  generated_at: string;
  entries: Record<string, { name: string; category: string; stars: number | null; archived: boolean }>;
}

export interface WeeklyMover {
  id: string;
  name: string;
  category: string;
  stars: number;
  delta: number;
}

export interface WeeklyReport {
  week: string;
  slug: string; // "2026-w48"
  start: Date; // Monday 00:00 UTC
  end: Date; // Sunday
  publishedAt: string; // closing snapshot time
  baselineWeek: string;
  risers: WeeklyMover[];
  added: { id: string; name: string; category: string }[];
  removed: { id: string; name: string; category: string }[];
  newlyArchived: { id: string; name: string; category: string }[];
  totalEntries: number;
}

const weeklyDir = resolve(process.cwd(), 'src/synced/weekly');

export function loadSnapshots(): WeeklySnapshot[] {
  const indexPath = resolve(weeklyDir, 'index.json');
  if (!existsSync(indexPath)) return [];
  const { weeks = [] } = JSON.parse(readFileSync(indexPath, 'utf-8')) as { weeks?: string[] };
  return [...weeks]
    .sort()
    .map((w) => JSON.parse(readFileSync(resolve(weeklyDir, `${w}.json`), 'utf-8')) as WeeklySnapshot);
}

/** Monday (UTC) of an ISO week id such as "2026-W48". */
export function isoWeekStart(week: string): Date {
  const [y, w] = week.split('-W').map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (w - 1) * 7);
  return monday;
}

export function isoWeekId(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // Thursday of this week decides the ISO year
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export const weekNumber = (week: string) => Number(week.split('-W')[1]);
export const weekYear = (week: string) => Number(week.split('-W')[0]);

const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fmtYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export function weekRangeLabel(report: Pick<WeeklyReport, 'start' | 'end'>): string {
  return `${fmt.format(report.start)} – ${fmtYear.format(report.end)}`;
}

function compare(prev: WeeklySnapshot, cur: WeeklySnapshot): WeeklyReport {
  const start = isoWeekStart(cur.week);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  const risers: WeeklyMover[] = [];
  const added = [];
  const newlyArchived = [];
  for (const [id, e] of Object.entries(cur.entries)) {
    const p = prev.entries[id];
    if (!p) {
      added.push({ id, name: e.name, category: e.category });
      continue;
    }
    if (e.stars != null && p.stars != null && e.stars > p.stars) {
      risers.push({ id, name: e.name, category: e.category, stars: e.stars, delta: e.stars - p.stars });
    }
    if (e.archived && !p.archived) newlyArchived.push({ id, name: e.name, category: e.category });
  }
  const removed = Object.entries(prev.entries)
    .filter(([id]) => !cur.entries[id])
    .map(([id, e]) => ({ id, name: e.name, category: e.category }));
  risers.sort((a, b) => b.delta - a.delta || b.stars - a.stars);
  return {
    week: cur.week,
    slug: cur.week.toLowerCase(),
    start,
    end,
    publishedAt: cur.generated_at,
    baselineWeek: prev.week,
    risers: risers.slice(0, 15),
    added,
    removed,
    newlyArchived,
    totalEntries: Object.keys(cur.entries).length,
  };
}

/**
 * Week-over-week reports for completed weeks only (the current ISO week is still changing),
 * newest first. A report needs the previous snapshot as its baseline.
 */
export function loadWeeklyReports(now = new Date()): WeeklyReport[] {
  const snapshots = loadSnapshots();
  const current = isoWeekId(now);
  const reports: WeeklyReport[] = [];
  for (let i = 1; i < snapshots.length; i++) {
    if (snapshots[i].week >= current) continue;
    reports.push(compare(snapshots[i - 1], snapshots[i]));
  }
  return reports.reverse();
}

/**
 * Live movers for the week in progress: current catalog stars against the last completed
 * week's closing snapshot. Falls back to the catalog's per-run delta when no snapshot exists.
 */
export function currentMovers(
  catalog: CatalogData,
  now = new Date()
): { since: string | null; risers: { entry: CatalogEntry; delta: number }[]; added: CatalogEntry[] } {
  const current = isoWeekId(now);
  const baseline = loadSnapshots()
    .filter((s) => s.week < current)
    .at(-1);
  if (!baseline) {
    return {
      since: null,
      risers: catalog.entries
        .filter((e) => (e.github?.stars_delta ?? 0) > 0)
        .map((entry) => ({ entry, delta: entry.github?.stars_delta ?? 0 }))
        .sort((a, b) => b.delta - a.delta),
      added: catalog.entries.filter((e) => e.is_new),
    };
  }
  const risers = catalog.entries
    .map((entry) => {
      const before = baseline.entries[entry.id]?.stars;
      const now = entry.github?.stars;
      return { entry, delta: before != null && now != null ? now - before : 0 };
    })
    .filter((x) => x.delta > 0)
    .sort((a, b) => b.delta - a.delta);
  return {
    since: baseline.generated_at,
    risers,
    added: catalog.entries.filter((e) => !baseline.entries[e.id]),
  };
}
