import type { Row } from './model.ts';

export interface QualityAudit {
  records: number;
  watchlist: number;
  expansion: number;
  low_confidence: number;
  monitor_only: number;
  category_median_rows: number;
  global_fallback_rows: number;
  missing_growth: number;
  missing_tracked_age: number;
  peer_groups: Record<string, number>;
  value_range_usd: [number, number];
}

/** Summarize coverage and missing evidence from the exact rows being emitted. */
export function qualityAudit(rows: Row[]): QualityAudit {
  const groups: Record<string, number> = {};
  for (const row of rows) groups[row.peer.group] = (groups[row.peer.group] ?? 0) + 1;
  const values = rows.map(row => row.implied_value_usd);
  return {
    records: rows.length,
    watchlist: rows.filter(row => row.tier === 'WATCHLIST').length,
    expansion: rows.filter(row => row.tier === 'EXPANSION').length,
    low_confidence: rows.filter(row => row.confidence === 'Low').length,
    monitor_only: rows.filter(row => row.farm_mode === 'monitor-only').length,
    category_median_rows: rows.filter(row => row.peer.source === 'category').length,
    global_fallback_rows: rows.filter(row => row.peer.source === 'global').length,
    missing_growth: rows.filter(row => row.change_7d === null).length,
    missing_tracked_age: rows.filter(row => row.age_days === null).length,
    peer_groups: Object.fromEntries(Object.entries(groups).sort(([a], [b]) => a.localeCompare(b))),
    value_range_usd: [Math.min(...values), Math.max(...values)],
  };
}
