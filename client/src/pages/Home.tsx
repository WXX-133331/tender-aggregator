import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { SyncBar, SyncHero, SyncLog } from '../components/SyncPanel';
import { Timeline } from '../components/TenderCard';
import { CORE_KEYWORDS, type Stats, type SyncStatus, type Tender } from '@shared/types';
import dayjs from 'dayjs';

export default function HomePage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [status, setStatus] = useState<SyncStatus[]>([]);
  const [recent, setRecent] = useState<Tender[]>([]);
  const [syncing, setSyncing] = useState(false);

  const loadAll = async () => {
    const [s, st, r] = await Promise.all([
      api.getStats(),
      api.getSyncStatus(),
      api.listTenders({ pageSize: 30 }),
    ]);
    setStats(s);
    setStatus(st);
    setRecent(r.items as any);
  };

  useEffect(() => {
    loadAll().catch(console.error);
  }, []);

  const onSync = async () => {
    setSyncing(true);
    try {
      // 静态站不支持立即同步，提示用户数据由 GitHub Actions 每日更新
      alert('数据由 GitHub Actions 每日自动更新。如需立即刷新，请稍后访问。');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <SyncBar status={status} loading={syncing} onSync={onSync} lastSyncAt={stats?.lastSyncAt ?? null} />

      <div className="p-6 md:p-10 space-y-10">
        {/* HERO */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <div className="text-eyebrow">DAILY DIGEST · 江浙沪皖</div>
            <h1 className="text-display text-4xl md:text-5xl lg:text-6xl leading-[1.05] mt-3">
              每天早晨八点，
              <br />
              把分散四地的
              <br />
              <span className="text-vermilion-500">生物医药招标</span>
              <br />
              汇成一束。
            </h1>
            <p className="mt-6 text-ink-700/80 leading-relaxed max-w-xl">
              聚焦 <span className="font-serif">辅助生殖 / 细胞培养 / 显微操作 / 细胞融合 / 程序化冷冻</span> 五大关键词，
              抓取江苏、浙江、上海、安徽四地政府采购与公共资源交易平台最新公告，
              去重、过滤、聚合。只展示核心关键词命中的项目。
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {CORE_KEYWORDS.map((k) => (
                <span key={k} className="tag-kw">{k}</span>
              ))}
            </div>

            <div className="mt-8 card-paper p-4">
              <div className="text-xs text-ink-700/60 font-mono mb-3">快速搜索真实招标信息</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  defaultValue="细胞培养"
                  placeholder="输入关键词，如：辅助生殖"
                  className="flex-1 input-text"
                  id="search-input"
                />
                <button
                  className="btn-ghost whitespace-nowrap"
                  onClick={() => {
                    const input = document.getElementById('search-input') as HTMLInputElement;
                    const kw = input.value.trim() || '细胞培养';
                    window.open(`https://www.baidu.com/s?wd=${encodeURIComponent(kw + ' 江浙沪皖 政府采购 招标公告')}`, '_blank');
                  }}
                >
                  搜索真实公告
                </button>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="card-paper p-6 relative overflow-hidden">
              <div className="absolute -top-6 -right-6 text-[140px] font-display font-serif text-ink-900/5 leading-none select-none">
                拾
              </div>
              <div className="text-eyebrow">TODAY · {dayjs().format('YYYY-MM-DD')}</div>
              <div className="mt-2 stat-number text-7xl text-ink-900">
                {String(stats?.todayCount ?? 0).padStart(2, '0')}
              </div>
              <div className="text-sm text-ink-700/60 mt-1 font-mono">条新增 / 命中 5 大关键词</div>
              <div className="hairline my-5" />
              <div className="grid grid-cols-3 gap-4">
                <Stat label="本周累计" value={stats?.weekCount ?? 0} />
                <Stat label="库内总量" value={stats?.totalCount ?? 0} />
                <Stat label="覆盖地区" value={4} suffix=" / 4" />
              </div>
            </div>
          </div>
        </section>

        {/* 数据卡 */}
        <section>
          <SectionTitle eyebrow="SOURCE · STATUS" title="四地数据源" subtitle="最近一次同步状态" />
          <div className="mt-4">
            <SyncHero status={status} onSync={onSync} loading={syncing} lastSyncAt={stats?.lastSyncAt ?? null} />
          </div>
        </section>

        {/* 关键词热度 */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-paper p-6">
            <SectionTitle eyebrow="KEYWORDS · TREND" title="关键词命中分布" />
            <div className="mt-5 space-y-3">
              {CORE_KEYWORDS.map((k) => {
                const c = stats?.keywordCounts[k] ?? 0;
                const max = Math.max(1, ...Object.values(stats?.keywordCounts ?? {}));
                const pct = (c / max) * 100;
                return (
                  <div key={k}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-serif tracking-wide">{k}</span>
                      <span className="stat-number text-bronze-500">{c}</span>
                    </div>
                    <div className="region-bar mt-1.5">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card-paper p-6">
            <SectionTitle eyebrow="REGIONS · DISTRIBUTION" title="地区分布" />
            <div className="mt-5 grid grid-cols-2 gap-4">
              {(['JS', 'ZJ', 'SH', 'AH'] as const).map((r) => {
                const c = stats?.regionCounts[r] ?? 0;
                const total = Math.max(1, stats?.totalCount ?? 1);
                return (
                  <div key={r} className="border border-ink-900/10 p-4">
                    <div className="text-eyebrow">{r}</div>
                    <div className="text-display text-2xl mt-1">
                      {r === 'JS' && '江苏'}
                      {r === 'ZJ' && '浙江'}
                      {r === 'SH' && '上海'}
                      {r === 'AH' && '安徽'}
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="stat-number text-3xl">{c}</span>
                      <span className="text-[11px] text-ink-700/50 font-mono">
                        {((c / total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 最新时间线 */}
        <section>
          <SectionTitle eyebrow="LATEST · 30 ENTRIES" title="最新抓取" subtitle="按发布日期倒序" />
          <div className="mt-5">
            <Timeline tenders={recent} />
          </div>
        </section>

        {/* 日志 */}
        <section>
          <SectionTitle eyebrow="LOGS" title="同步日志" />
          <div className="mt-4">
            <SyncLog status={status} />
          </div>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div>
      <div className="text-[11px] text-ink-700/50 font-mono tracking-widest">{label}</div>
      <div className="mt-1 stat-number text-2xl text-ink-900">
        {value}
        {suffix && <span className="text-sm text-ink-700/50 ml-1">{suffix}</span>}
      </div>
    </div>
  );
}

function SectionTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div>
      <div className="text-eyebrow">{eyebrow}</div>
      <div className="flex items-baseline gap-3 mt-1">
        <h2 className="text-display text-2xl md:text-3xl">{title}</h2>
        {subtitle && <span className="text-sm text-ink-700/50 font-mono">{subtitle}</span>}
      </div>
    </div>
  );
}
