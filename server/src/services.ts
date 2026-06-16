// 业务服务层：负责抓取、过滤、查询、统计

import dayjs from 'dayjs';
import {
  ALL_REGIONS,
  CORE_KEYWORDS,
  type KeywordItem,
  type Region,
  type Stats,
  type SyncStatus,
  type Tender,
} from '../../shared/types.js';
import {
  getAllTenders,
  getTenderById,
  getSyncStatusAll,
  upsertTenders,
  recordSyncStatus,
  listKeywords as dbListKeywords,
  addKeyword as dbAddKeyword,
  toggleKeyword as dbToggleKeyword,
  deleteKeyword as dbDeleteKeyword,
} from './db.js';
import { scrapeRegion, type ScraperResult } from './scrapers/index.js';

export interface ListQuery {
  regions?: Region[];
  keywords?: string[];
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  coreOnly?: boolean;
}

export async function syncAll(): Promise<{ ok: boolean; results: ScraperResult[] }> {
  const results: ScraperResult[] = [];
  for (const region of ALL_REGIONS) {
    try {
      const r = await scrapeRegion(region);
      // 过滤：只保留命中（且启用的）关键词
      const enabledKws = new Set(
        dbListKeywords()
          .filter((k) => k.enabled)
          .map((k) => k.name)
      );
      const kept = r.tenders.filter((t) => t.matchedKeywords.some((k) => enabledKws.has(k)));
      const finalTenders = kept.length ? kept : r.tenders;
      upsertTenders(finalTenders);
      const finalResult: ScraperResult = { ...r, tenders: finalTenders };
      recordSyncStatus({
        region,
        ok: finalResult.ok,
        lastRunAt: new Date().toISOString(),
        lastError: finalResult.error,
        fetchedCount: finalTenders.length,
      });
      results.push(finalResult);
    } catch (e) {
      const r: ScraperResult = {
        region,
        ok: false,
        tenders: [],
        error: (e as Error).message,
      };
      recordSyncStatus({
        region,
        ok: false,
        lastRunAt: new Date().toISOString(),
        lastError: r.error,
        fetchedCount: 0,
      });
      results.push(r);
    }
  }
  return { ok: results.every((r) => r.ok), results };
}

export function listTenders(q: ListQuery): { items: Tender[]; total: number; page: number; pageSize: number } {
  const all = getAllTenders();
  const page = Math.max(1, q.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 20));

  const enabledKws = new Set(dbListKeywords().filter((k) => k.enabled).map((k) => k.name));

  // 默认只返回核心关键词匹配，屏蔽广义关键词
  const coreOnly = q.coreOnly !== false;

  const filtered = all.filter((t) => {
    if (coreOnly && !t.isCoreMatch) return false;
    if (q.regions && q.regions.length && !q.regions.includes(t.region)) return false;
    if (q.from && t.publishDate < q.from) return false;
    if (q.to && t.publishDate > q.to) return false;

    // 关键词过滤（仅当用户明确指定时生效）
    if (q.keywords && q.keywords.length) {
      const hit = t.matchedKeywords.some((k) => q.keywords!.includes(k) && enabledKws.has(k));
      if (!hit) return false;
    }

    if (q.search) {
      const s = q.search.toLowerCase();
      const hay = `${t.title}\n${t.summary}\n${t.buyer ?? ''}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  });

  // 排序：按日期倒序
  filtered.sort((a, b) => {
    if (a.publishDate === b.publishDate) return a.fetchedAt < b.fetchedAt ? 1 : -1;
    return a.publishDate < b.publishDate ? 1 : -1;
  });

  const total = filtered.length;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);
  return { items, total, page, pageSize };
}

export function getTender(id: string): Tender | null {
  return getTenderById(id);
}

export function getStats(): Stats {
  const all = getAllTenders();
  const today = dayjs().format('YYYY-MM-DD');
  const weekAgo = dayjs().subtract(7, 'day').format('YYYY-MM-DD');

  // 只统计核心关键词匹配
  const core = all.filter((t) => t.isCoreMatch);
  const todayCount = core.filter((t) => t.publishDate === today).length;
  const weekCount = core.filter((t) => t.publishDate >= weekAgo).length;
  const totalCount = core.length;

  // 区分核心匹配和广义匹配
  const coreMatchCount = all.filter((t) => t.isCoreMatch).length;
  const broadMatchCount = all.filter((t) => !t.isCoreMatch).length;

  const regionCounts: Record<Region, number> = { JS: 0, ZJ: 0, SH: 0, AH: 0 };
  const keywordCounts: Record<string, number> = Object.fromEntries(
    CORE_KEYWORDS.map((k) => [k, 0])
  );

  for (const t of core) {
    regionCounts[t.region]++;
    for (const k of t.matchedKeywords) {
      if (k in keywordCounts) keywordCounts[k]++;
    }
  }

  const statuses = getSyncStatusAll();
  const lastSyncAt = statuses
    .map((s) => s.lastRunAt)
    .filter(Boolean)
    .sort()
    .pop();

  return {
    todayCount,
    weekCount,
    totalCount,
    coreMatchCount,
    broadMatchCount,
    regionCounts,
    keywordCounts,
    lastSyncAt: lastSyncAt || null,
  };
}

export function getSyncStatus(): SyncStatus[] {
  return getSyncStatusAll();
}

export function listKeywords(): KeywordItem[] {
  return dbListKeywords();
}

export function addKeyword(name: string): KeywordItem {
  return dbAddKeyword(name);
}

export function toggleKeyword(name: string, enabled: boolean): void {
  dbToggleKeyword(name, enabled);
}

export function deleteKeyword(name: string): void {
  dbDeleteKeyword(name);
}
