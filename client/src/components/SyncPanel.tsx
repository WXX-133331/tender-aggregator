import dayjs from 'dayjs';
import type { SyncStatus } from '@shared/types';
import { REGION_META, type Region } from '@shared/types';
import { ArrowUpRight, RotateCw, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

interface Props {
  status: SyncStatus[];
  loading: boolean;
  onSync: () => void;
  lastSyncAt: string | null;
}

function timeAgo(iso?: string) {
  if (!iso) return '尚未执行';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return `${m} 分钟前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前`;
  return dayjs(iso).format('YYYY-MM-DD HH:mm');
}

export function SyncBar({ status, loading, onSync, lastSyncAt }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3 border-b border-ink-900/10 bg-paper-50/60">
      {status.map((s) => {
        const meta = REGION_META[s.region as Region];
        const run = !!s.lastRunAt;
        return (
          <div key={s.region} className="flex items-center gap-2 text-xs">
            <span
              className={`led ${!run ? 'led-off' : !s.ok ? 'led-fail' : ''}`}
              aria-label={run ? (s.ok ? 'ok' : 'fail') : 'idle'}
            />
            <span className="font-serif tracking-wide text-ink-900">{meta.name}</span>
            <span className="font-mono text-ink-700/50">{s.fetchedCount} 条</span>
            <span className="font-mono text-ink-700/40 hidden md:inline">
              · {timeAgo(s.lastRunAt)}
            </span>
          </div>
        );
      })}
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-ink-700/50">
          <Clock size={12} />
          <span>上次同步 · {timeAgo(lastSyncAt ?? undefined)}</span>
        </div>
        <button
          className="btn-ghost disabled:opacity-50"
          onClick={onSync}
          disabled={loading}
        >
          <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? '同步中…' : '立即同步'}</span>
        </button>
      </div>
    </div>
  );
}

export function SyncHero({
  status,
  onSync,
  loading,
  lastSyncAt,
}: {
  status: SyncStatus[];
  onSync: () => void;
  loading: boolean;
  lastSyncAt: string | null;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {status.map((s) => {
        const meta = REGION_META[s.region as Region];
        const run = !!s.lastRunAt;
        return (
          <div key={s.region} className="card-paper p-4 relative overflow-hidden">
            <div
              className="absolute top-0 left-0 w-1 h-full"
              style={{ background: meta.color }}
            />
            <div className="flex items-start justify-between">
              <div>
                <div className="text-eyebrow">{s.region} · {meta.short}</div>
                <div className="text-display text-lg mt-1">{meta.name}</div>
              </div>
              {run ? (
                s.ok ? (
                  <CheckCircle2 size={16} className="text-emerald-700" />
                ) : (
                  <AlertCircle size={16} className="text-vermilion-500" />
                )
              ) : (
                <div className="w-4 h-4 rounded-full border border-ink-700/30" />
              )}
            </div>
            <div className="mt-4 stat-number text-3xl text-ink-900">{s.fetchedCount}</div>
            <div className="text-[11px] text-ink-700/50 font-mono mt-1">条 · 累计抓取</div>
            <div className="hairline my-3" />
            <div className="flex items-center justify-between text-[11px] font-mono text-ink-700/60">
              <span>{timeAgo(s.lastRunAt)}</span>
              {s.lastError && (
                <span className="text-vermilion-500 truncate max-w-[140px]">
                  {s.lastError}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SyncLog({ status }: { status: SyncStatus[] }) {
  return (
    <div className="card-paper p-4 font-mono text-xs leading-relaxed">
      <div className="text-eyebrow mb-2 text-bronze-500">SYNC_LOG</div>
      <div className="space-y-1">
        {status.map((s) => {
          const meta = REGION_META[s.region as Region];
          const ok = s.ok ? 'OK ' : 'ERR';
          const t = s.lastRunAt ? dayjs(s.lastRunAt).format('YYYY-MM-DD HH:mm:ss') : '----/--/-- --:--:--';
          return (
            <div key={s.region} className="flex gap-3 items-start">
              <span className={s.ok ? 'text-emerald-700' : 'text-vermilion-500'}>
                [{ok}]
              </span>
              <span className="text-ink-700/50 w-[150px]">{t}</span>
              <span className="text-ink-900">{meta.full}</span>
              <span className="text-ink-700/40">→</span>
              <span className="text-bronze-500">{s.fetchedCount} 条</span>
              {s.lastError && (
                <span className="text-vermilion-500 truncate">· {s.lastError}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { ArrowUpRight };
