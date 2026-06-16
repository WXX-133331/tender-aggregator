// 纯 JS 文件型 JSON 存储 —— 避免 better-sqlite3 的原生编译依赖
// 结构与原 SQLite schema 一致；性能上数据量在万级以下完全够用

import fs from 'node:fs';
import path from 'node:path';
import { DB_PATH } from './config.js';
import { CORE_KEYWORDS, type Region, type Tender, type SyncStatus } from '../../shared/types.js';

interface Store {
  tenders: Tender[];
  keywords: { name: string; enabled: boolean }[];
  syncStatus: Record<Region, SyncStatus>;
}

const EMPTY: Store = {
  tenders: [],
  keywords: CORE_KEYWORDS.map((k) => ({ name: k, enabled: true })),
  syncStatus: {
    JS: { region: 'JS', ok: false, lastRunAt: '', fetchedCount: 0 },
    ZJ: { region: 'ZJ', ok: false, lastRunAt: '', fetchedCount: 0 },
    SH: { region: 'SH', ok: false, lastRunAt: '', fetchedCount: 0 },
    AH: { region: 'AH', ok: false, lastRunAt: '', fetchedCount: 0 },
  },
};

let store: Store | null = null;
let writeTimer: NodeJS.Timeout | null = null;

function readFromDisk(): Store {
  try {
    if (!fs.existsSync(DB_PATH)) return structuredClone(EMPTY);
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const data = JSON.parse(raw) as Partial<Store>;
    return {
      tenders: Array.isArray(data.tenders) ? data.tenders : [],
      keywords:
        Array.isArray(data.keywords) && data.keywords.length
          ? data.keywords
          : structuredClone(EMPTY.keywords),
      syncStatus: { ...EMPTY.syncStatus, ...(data.syncStatus ?? {}) },
    };
  } catch (e) {
    console.warn('[store] failed to read, fallback to empty:', (e as Error).message);
    return structuredClone(EMPTY);
  }
}

function scheduleWrite() {
  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    flush();
  }, 200);
}

export function flush() {
  if (!store) return;
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmp, DB_PATH);
}

export function getStore(): Store {
  if (!store) {
    store = readFromDisk();
    // 进程退出时确保落盘
    process.on('exit', flush);
    process.on('SIGINT', () => {
      flush();
      process.exit(0);
    });
    process.on('SIGTERM', () => {
      flush();
      process.exit(0);
    });
  }
  return store;
}

export function persist(): void {
  scheduleWrite();
}

// ---------- 关键词 ----------

export function listKeywords(): { name: string; enabled: boolean; isCore: boolean }[] {
  return getStore()
    .keywords.map((k) => ({
      name: k.name,
      enabled: k.enabled,
      isCore: (CORE_KEYWORDS as readonly string[]).includes(k.name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
}

export function addKeyword(name: string) {
  const s = getStore();
  if (!s.keywords.find((k) => k.name === name)) {
    s.keywords.push({ name, enabled: true });
    persist();
  }
  return { name, enabled: true, isCore: false };
}

export function toggleKeyword(name: string, enabled: boolean) {
  const s = getStore();
  const k = s.keywords.find((x) => x.name === name);
  if (k) {
    k.enabled = enabled;
    persist();
  }
}

export function deleteKeyword(name: string) {
  const s = getStore();
  s.keywords = s.keywords.filter((k) => k.name !== name);
  persist();
}

// ---------- 招标 ----------

export function upsertTenders(items: Tender[]) {
  const s = getStore();
  const map = new Map(s.tenders.map((t) => [t.id, t]));
  for (const it of items) map.set(it.id, it);
  s.tenders = [...map.values()];
  // 保留最近 10000 条以避免无限增长
  if (s.tenders.length > 10000) {
    // 降序排列：最新的在前，保留前 10000 条（最新）
    s.tenders.sort((a, b) => {
      if (a.publishDate !== b.publishDate) return a.publishDate < b.publishDate ? 1 : -1;
      return a.fetchedAt < b.fetchedAt ? 1 : -1;
    });
    s.tenders = s.tenders.slice(0, 10000); // 保留最新 10000 条
  }
  persist();
}

export function getAllTenders(): Tender[] {
  return getStore().tenders;
}

export function getTenderById(id: string): Tender | null {
  return getStore().tenders.find((t) => t.id === id) ?? null;
}

// ---------- 同步状态 ----------

export function recordSyncStatus(status: SyncStatus) {
  const s = getStore();
  s.syncStatus[status.region] = status;
  persist();
}

export function getSyncStatusAll(): SyncStatus[] {
  const s = getStore();
  return (['JS', 'ZJ', 'SH', 'AH'] as Region[]).map((r) => s.syncStatus[r]);
}
