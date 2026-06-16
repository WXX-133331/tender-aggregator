// 全局状态：筛选条件、关键词、统计等
import { create } from 'zustand';
import { ALL_REGIONS, CORE_KEYWORDS, type Region } from '@shared/types';

interface FilterState {
  regions: Set<Region>;
  keywords: Set<string>;
  from: string;
  to: string;
  search: string;
  page: number;
  pageSize: number;
  setRegions: (rs: Region[]) => void;
  toggleRegion: (r: Region) => void;
  setKeywords: (ks: string[]) => void;
  toggleKeyword: (k: string) => void;
  setFrom: (d: string) => void;
  setTo: (d: string) => void;
  setSearch: (s: string) => void;
  reset: () => void;
}

export const useFilterStore = create<FilterState>((set, get) => ({
  regions: new Set(ALL_REGIONS),
  keywords: new Set<string>(CORE_KEYWORDS as unknown as string[]),
  from: '',
  to: '',
  search: '',
  page: 1,
  pageSize: 50,
  setRegions: (rs) => set({ regions: new Set(rs), page: 1 }),
  toggleRegion: (r) => {
    const next = new Set(get().regions);
    if (next.has(r)) next.delete(r);
    else next.add(r);
    set({ regions: next, page: 1 });
  },
  setKeywords: (ks) => set({ keywords: new Set(ks), page: 1 }),
  toggleKeyword: (k) => {
    const next = new Set(get().keywords);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    set({ keywords: next, page: 1 });
  },
  setFrom: (d) => set({ from: d, page: 1 }),
  setTo: (d) => set({ to: d, page: 1 }),
  setSearch: (s) => set({ search: s, page: 1 }),
  reset: () =>
    set({
      regions: new Set(ALL_REGIONS),
      keywords: new Set<string>(CORE_KEYWORDS as unknown as string[]),
      from: '',
      to: '',
      search: '',
      page: 1,
    }),
}));

export function buildQuery(state: FilterState, extra: Record<string, string | number> = {}) {
  const params = new URLSearchParams();
  if (state.regions.size > 0 && state.regions.size < ALL_REGIONS.length) {
    params.set('region', [...state.regions].join(','));
  }
  if (state.keywords.size > 0 && state.keywords.size < CORE_KEYWORDS.length) {
    params.set('keyword', [...state.keywords].join(','));
  }
  if (state.from) params.set('from', state.from);
  if (state.to) params.set('to', state.to);
  if (state.search) params.set('search', state.search);
  params.set('page', String(state.page));
  params.set('pageSize', String(state.pageSize));
  for (const [k, v] of Object.entries(extra)) params.set(k, String(v));
  return params.toString();
}
