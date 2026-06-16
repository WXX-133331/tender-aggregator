import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { TenderCard } from '../components/TenderCard';
import { useFilterStore, buildQuery } from '../store/filterStore';
import {
  ALL_REGIONS,
  CORE_KEYWORDS,
  REGION_META,
  type Region,
  type Tender,
  type TenderListResponse,
} from '@shared/types';
import { Search, FilterX, ChevronLeft, ChevronRight, Grid3x3, Rows3 } from 'lucide-react';

export default function TendersPage() {
  const filter = useFilterStore();
  const [data, setData] = useState<TenderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'card' | 'row'>('card');
  const [keywordDraft, setKeywordDraft] = useState(filter.search);

  const qs = useMemo(() => buildQuery(filter), [filter]);

  useEffect(() => {
    setLoading(true);
    api
      .listTenders({
        regions: filter.regions.size < ALL_REGIONS.length ? [...filter.regions] : undefined,
        keywords: filter.keywords.size < CORE_KEYWORDS.length ? [...filter.keywords] : undefined,
        from: filter.from || undefined,
        to: filter.to || undefined,
        search: filter.search || undefined,
        page: filter.page,
        pageSize: filter.pageSize,
      })
      .then(setData)
      .finally(() => setLoading(false));
  }, [qs, filter]);

  useEffect(() => {
    const t = setTimeout(() => filter.setSearch(keywordDraft), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keywordDraft]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / filter.pageSize)) : 1;

  return (
    <div className="p-6 md:p-10 space-y-6">
      <div>
        <div className="text-eyebrow">TENDERS · 全部</div>
        <h1 className="text-display text-3xl md:text-4xl mt-2">招标列表</h1>
        <p className="text-ink-700/70 mt-1 text-sm">
          共 <span className="stat-number text-bronze-500">{data?.total ?? 0}</span> 条结果 ·
          按发布日期倒序
        </p>
      </div>

      {/* 筛选栏 */}
      <div className="card-paper p-5 sticky top-0 z-10 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-700/50" />
            <input
              value={keywordDraft}
              onChange={(e) => setKeywordDraft(e.target.value)}
              placeholder="搜索标题 / 采购方 / 摘要…"
              className="w-full pl-9 pr-3 py-2 bg-paper-50 border border-ink-900/15 focus:border-vermilion-500 focus:outline-none font-mono text-sm"
            />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              className="btn-ghost"
              onClick={() => filter.reset()}
              title="重置筛选"
            >
              <FilterX size={14} />
              重置
            </button>
            <div className="flex border border-ink-900/20">
              <button
                className={`p-2 ${view === 'card' ? 'bg-ink-900 text-paper-50' : 'text-ink-700 hover:bg-ink-900/5'}`}
                onClick={() => setView('card')}
                aria-label="card"
              >
                <Grid3x3 size={14} />
              </button>
              <button
                className={`p-2 ${view === 'row' ? 'bg-ink-900 text-paper-50' : 'text-ink-700 hover:bg-ink-900/5'}`}
                onClick={() => setView('row')}
                aria-label="row"
              >
                <Rows3 size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="hairline my-4" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-eyebrow mb-2">REGION · 地区</div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_REGIONS.map((r) => {
                const active = filter.regions.has(r);
                return (
                  <button
                    key={r}
                    className={`chip ${active ? 'chip-active' : ''}`}
                    onClick={() => filter.toggleRegion(r)}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: REGION_META[r].color }}
                    />
                    {REGION_META[r].name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div className="text-eyebrow mb-2">KEYWORD · 关键词</div>
            <div className="flex flex-wrap gap-1.5">
              {CORE_KEYWORDS.map((k) => {
                const active = filter.keywords.has(k);
                return (
                  <button
                    key={k}
                    className={`chip ${active ? 'chip-active' : ''}`}
                    onClick={() => filter.toggleKeyword(k)}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-mono text-ink-700/50 w-12">FROM</label>
            <input
              type="date"
              value={filter.from}
              onChange={(e) => filter.setFrom(e.target.value)}
              className="flex-1 px-2 py-1.5 bg-paper-50 border border-ink-900/15 text-sm font-mono"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-mono text-ink-700/50 w-12">TO</label>
            <input
              type="date"
              value={filter.to}
              onChange={(e) => filter.setTo(e.target.value)}
              className="flex-1 px-2 py-1.5 bg-paper-50 border border-ink-900/15 text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* 列表 */}
      {loading ? (
        <SkeletonList view={view} />
      ) : !data || data.items.length === 0 ? (
        <Empty />
      ) : (
        <div
          className={
            view === 'card'
              ? 'grid grid-cols-1 lg:grid-cols-2 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {data.items.map((t, i) => (
            <TenderCard key={t.id} tender={t} index={i} compact={view === 'row'} />
          ))}
        </div>
      )}

      {/* 分页 */}
      {data && data.total > filter.pageSize && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            className="btn-ghost"
            disabled={filter.page <= 1}
            onClick={() => useFilterStore.setState({ page: filter.page - 1 })}
          >
            <ChevronLeft size={14} />
            上一页
          </button>
          <div className="text-xs font-mono text-ink-700/60">
            第 {filter.page} / {totalPages} 页
          </div>
          <button
            className="btn-ghost"
            disabled={filter.page >= totalPages}
            onClick={() => useFilterStore.setState({ page: filter.page + 1 })}
          >
            下一页
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function SkeletonList({ view }: { view: 'card' | 'row' }) {
  return (
    <div
      className={
        view === 'card'
          ? 'grid grid-cols-1 lg:grid-cols-2 gap-4'
          : 'flex flex-col gap-3'
      }
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card-paper p-5 animate-pulse">
          <div className="h-3 bg-ink-900/10 w-1/3" />
          <div className="h-5 bg-ink-900/10 w-4/5 mt-3" />
          <div className="h-3 bg-ink-900/10 w-2/3 mt-2" />
          <div className="flex gap-2 mt-3">
            <div className="h-4 w-16 bg-ink-900/10" />
            <div className="h-4 w-16 bg-ink-900/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty() {
  return (
    <div className="card-paper p-16 text-center">
      <div className="text-eyebrow">EMPTY</div>
      <div className="text-display text-2xl mt-2">没有匹配到任何结果</div>
      <div className="text-sm text-ink-700/60 mt-2">
        试着调整筛选条件，或者点击"立即同步"刷新数据。
      </div>
    </div>
  );
}
