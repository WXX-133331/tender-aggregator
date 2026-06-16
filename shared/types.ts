// 跨前后端共享的类型定义

export type Region = 'JS' | 'ZJ' | 'SH' | 'AH';

export const REGION_META: Record<Region, { name: string; short: string; full: string; color: string }> = {
  JS: { name: '江苏', short: '苏', full: '江苏省政府采购中心', color: '#7B8FA1' },
  ZJ: { name: '浙江', short: '浙', full: '浙江省公共资源交易中心', color: '#5B7A60' },
  SH: { name: '上海', short: '沪', full: '上海市政府采购中心', color: '#B5351B' },
  AH: { name: '安徽', short: '皖', full: '安徽省公共资源交易集团', color: '#8A6B3B' },
};

export const ALL_REGIONS: Region[] = ['JS', 'ZJ', 'SH', 'AH'];

export const CORE_KEYWORDS = [
  '显微',
  '培养箱',
  '融合仪',
  '程序化冷冻',
] as const;

export type Keyword = (typeof CORE_KEYWORDS)[number];

export interface Tender {
  id: string;
  title: string;
  url: string;
  region: Region;
  source: string;
  publishDate: string; // ISO yyyy-MM-dd
  amount?: string;
  buyer?: string;
  summary: string;
  matchedKeywords: string[];
  isCoreMatch?: boolean; // 是否命中核心5关键词；false=只命中广义医疗关键词
  fetchedAt: string; // ISO datetime
}

export interface Stats {
  todayCount: number;
  weekCount: number;
  totalCount: number;
  coreMatchCount: number; // 命中5大核心关键词的项目数
  broadMatchCount: number; // 广义医疗/实验室相关的项目数
  regionCounts: Record<Region, number>;
  keywordCounts: Record<string, number>;
  lastSyncAt: string | null;
}

export interface SyncStatus {
  region: Region;
  ok: boolean;
  lastRunAt: string;
  lastError?: string;
  fetchedCount: number;
}

export interface TenderListResponse {
  items: Tender[];
  total: number;
  page: number;
  pageSize: number;
}

export interface KeywordItem {
  name: string;
  enabled: boolean;
  isCore: boolean;
}
