/**
 * 抓取脚本：执行后把数据写入 client/public/data/tenders.json
 * 供 GitHub Actions 每天运行，提交 JSON 后由 Vercel 自动部署。
 *
 * 运行方式：npx tsx scripts/fetch.ts
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import dayjs from 'dayjs';
import { scrapeAllRegions } from '../server/src/scrapers/index.js';
import type { Region, Stats, SyncStatus, Tender, KeywordItem } from '../shared/types.js';
import { CORE_KEYWORDS } from '../shared/types.js';

const OUT_DIR = path.resolve('client/public/data');
const OUT_FILE = path.join(OUT_DIR, 'tenders.json');
const HISTORY_FILE = path.join(OUT_DIR, 'tenders-history.json');

const MAX_TENDERS = 8000; // 静态文件不能太大

interface DBShape {
  tenders: Tender[];
  stats: Stats | null;
  syncStatus: SyncStatus[];
  keywords: KeywordItem[];
}

async function loadExisting(): Promise<DBShape> {
  try {
    const text = await fs.readFile(OUT_FILE, 'utf-8');
    const obj = JSON.parse(text);
    return {
      tenders: Array.isArray(obj.tenders) ? obj.tenders : [],
      stats: obj.stats ?? null,
      syncStatus: Array.isArray(obj.syncStatus) ? obj.syncStatus : [],
      keywords: Array.isArray(obj.keywords) ? obj.keywords : [],
    };
  } catch {
    return { tenders: [], stats: null, syncStatus: [], keywords: [] };
  }
}

function computeStats(tenders: Tender[]): Stats {
  const today = dayjs().format('YYYY-MM-DD');
  const weekAgo = dayjs().subtract(7, 'day').format('YYYY-MM-DD');

  const core = tenders.filter((t) => t.isCoreMatch);
  const todayCount = core.filter((t) => t.publishDate === today).length;
  const weekCount = core.filter((t) => t.publishDate >= weekAgo).length;

  const regionCounts: Record<Region, number> = { JS: 0, ZJ: 0, SH: 0, AH: 0 };
  const keywordCounts: Record<string, number> = Object.fromEntries(CORE_KEYWORDS.map((k) => [k, 0]));
  for (const t of core) {
    regionCounts[t.region]++;
    for (const k of t.matchedKeywords) {
      if (k in keywordCounts) keywordCounts[k]++;
    }
  }

  return {
    todayCount,
    weekCount,
    totalCount: core.length,
    coreMatchCount: core.length,
    broadMatchCount: 0,
    regionCounts,
    keywordCounts,
    lastSyncAt: dayjs().toISOString(),
  };
}

function buildKeywords(): KeywordItem[] {
  return CORE_KEYWORDS.map((name) => ({
    name,
    isCore: true,
    enabled: true,
  }));
}

async function main() {
  const startedAt = dayjs();
  console.log(`[fetch] starting at ${startedAt.toISOString()}`);

  const existing = await loadExisting();
  console.log(`[fetch] existing tenders: ${existing.tenders.length}`);

  let scraped: Tender[] = [];
  let statusItems: SyncStatus[] = [];

  try {
    const results = await scrapeAllRegions();
    for (const r of results) {
      scraped.push(...r.tenders);
      statusItems.push({
        region: r.region,
        fetchedCount: r.rawFetched ?? 0,
        matchedCount: r.broadMatched ?? r.tenders.length,
        coreMatchCount: r.tenders.filter((t) => t.isCoreMatch).length,
        startedAt: startedAt.toISOString(),
        finishedAt: dayjs().toISOString(),
        warnings: r.error ? [r.error] : [],
      });
    }
  } catch (e) {
    console.error('[fetch] scraping failed:', e);
    statusItems.push({
      region: 'ALL' as any,
      fetchedCount: 0,
      matchedCount: 0,
      coreMatchCount: 0,
      startedAt: startedAt.toISOString(),
      finishedAt: dayjs().toISOString(),
      warnings: [String((e as Error).message ?? e)],
    });
  }

  console.log(`[fetch] scraped ${scraped.length} new items`);

  // 合并去重（按 id）
  const map = new Map<string, Tender>();
  for (const t of existing.tenders) map.set(t.id, t);
  for (const t of scraped) map.set(t.id, t);
  const merged = [...map.values()];

  // 排序：日期降序 → fetch 时间降序
  merged.sort((a, b) => {
    if (a.publishDate !== b.publishDate) return a.publishDate < b.publishDate ? 1 : -1;
    return a.fetchedAt < b.fetchedAt ? 1 : -1;
  });

  // 截断
  const trimmed = merged.slice(0, MAX_TENDERS);

  const stats = computeStats(trimmed);
  const keywords = buildKeywords();

  // 备份 history（旧数据，仅用于调试，可选）
  try {
    await fs.writeFile(
      HISTORY_FILE,
      JSON.stringify({ prevTotal: existing.tenders.length, newTotal: trimmed.length, at: dayjs().toISOString() }, null, 2),
    );
  } catch {
    // ignore
  }

  const out: DBShape = {
    tenders: trimmed,
    stats,
    syncStatus: statusItems,
    keywords,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(out));

  const sizeKB = (JSON.stringify(out).length / 1024).toFixed(1);
  console.log(`[fetch] wrote ${trimmed.length} tenders (${sizeKB} KB) → ${OUT_FILE}`);
  console.log(`[fetch] core matches: ${stats.coreMatchCount}, by region: ${JSON.stringify(stats.regionCounts)}`);
  console.log(`[fetch] done in ${dayjs().diff(startedAt, 'second')}s`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
