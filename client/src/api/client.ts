// 纯静态版本：直接读取 /data/tenders.json
// GitHub Actions 每天抓取并提交这个 JSON 文件

import type { Tender, Stats, SyncStatus, KeywordItem } from '@shared/types';

let cache: { tenders: Tender[]; stats: Stats | null; syncStatus: SyncStatus[]; keywords: KeywordItem[] } | null = null;
let loadPromise: Promise<typeof cache> | null = null;

async function loadAll() {
  const res = await fetch('/data/tenders.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  cache = {
    tenders: (data.tenders as Tender[]) ?? [],
    stats: (data.stats as Stats) ?? null,
    syncStatus: (data.syncStatus as SyncStatus[]) ?? [],
    keywords: (data.keywords as KeywordItem[]) ?? [],
  };
  return cache!;
}

function ensureLoaded() {
  if (cache) return Promise.resolve(cache);
  if (!loadPromise) loadPromise = loadAll();
  return loadPromise;
}

function matchCore(item: Tender, coreOnly: boolean) {
  return coreOnly ? item.isCoreMatch === true : true;
}

export interface ListQuery {
  regions?: string[];
  keywords?: string[];
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  coreOnly?: boolean;
}

export const api = {
  async listTenders(q: ListQuery = {}) {
    const data = await ensureLoaded();
    const all = data.tenders;
    const coreOnly = q.coreOnly !== false;
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 20));

    const filtered = all.filter((t) => {
      if (coreOnly && !t.isCoreMatch) return false;
      if (q.regions && q.regions.length && !q.regions.includes(t.region)) return false;
      if (q.from && t.publishDate < q.from) return false;
      if (q.to && t.publishDate > q.to) return false;
      if (q.keywords && q.keywords.length) {
        const hit = t.matchedKeywords.some((k) => q.keywords!.includes(k));
        if (!hit) return false;
      }
      if (q.search) {
        const s = q.search.toLowerCase();
        const hay = `${t.title}\n${t.summary}\n${t.buyer ?? ''}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (a.publishDate === b.publishDate) return a.fetchedAt < b.fetchedAt ? 1 : -1;
      return a.publishDate < b.publishDate ? 1 : -1;
    });

    return {
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getTender(id: string): Promise<Tender | null> {
    const data = await ensureLoaded();
    return data.tenders.find((t) => t.id === id) ?? null;
  },

  async getStats(): Promise<Stats> {
    const data = await ensureLoaded();
    if (data.stats) return data.stats;
    // fallback
    const all = data.tenders;
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const core = all.filter((t) => t.isCoreMatch);
    return {
      todayCount: core.filter((t) => t.publishDate === today).length,
      weekCount: core.filter((t) => t.publishDate >= weekAgo).length,
      totalCount: core.length,
      coreMatchCount: core.length,
      broadMatchCount: 0,
      regionCounts: { JS: 0, ZJ: 0, SH: 0, AH: 0 },
      keywordCounts: {},
      lastSyncAt: null,
    };
  },

  async getSyncStatus(): Promise<SyncStatus[]> {
    const data = await ensureLoaded();
    return data.syncStatus;
  },

  async listKeywords(): Promise<KeywordItem[]> {
    const data = await ensureLoaded();
    return data.keywords;
  },
};

