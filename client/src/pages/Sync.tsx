import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { SyncHero, SyncLog } from '../components/SyncPanel';
import type { Stats, SyncStatus } from '@shared/types';
import { Calendar } from 'lucide-react';

export default function SyncPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [status, setStatus] = useState<SyncStatus[]>([]);

  useEffect(() => {
    Promise.all([api.getStats(), api.getSyncStatus()])
      .then(([s, st]) => {
        setStats(s);
        setStatus(st);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="p-6 md:p-10 space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-eyebrow">SYNC · CENTER</div>
          <h1 className="text-display text-3xl md:text-4xl mt-2">同步中心</h1>
          <p className="text-ink-700/70 mt-1 text-sm">
            每日 08:00（Asia/Shanghai）由 GitHub Actions 自动抓取并提交。
          </p>
        </div>
      </div>

      <div className="card-paper p-5 flex items-center gap-4">
        <div className="w-10 h-10 border border-ink-900/15 flex items-center justify-center">
          <Calendar size={16} className="text-bronze-500" />
        </div>
        <div>
          <div className="text-eyebrow">CRON</div>
          <div className="font-mono text-sm mt-0.5">
            <span className="text-ink-900">0 8 * * *</span>{' '}
            <span className="text-ink-700/50">Asia/Shanghai</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-6 text-sm">
          <KV label="今日新增" value={stats?.todayCount ?? 0} />
          <KV label="本周累计" value={stats?.weekCount ?? 0} />
          <KV label="库内总量" value={stats?.totalCount ?? 0} />
        </div>
      </div>

      <section>
        <div className="text-eyebrow">SOURCE · STATUS</div>
        <h2 className="text-display text-2xl mt-1 mb-4">各地区抓取源</h2>
        <SyncHero status={status} loading={false} lastSyncAt={stats?.lastSyncAt ?? null} />
      </section>

      <section>
        <div className="text-eyebrow">LOGS</div>
        <h2 className="text-display text-2xl mt-1 mb-4">同步日志</h2>
        <SyncLog status={status} />
      </section>
    </div>
  );
}

function KV({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-[11px] text-ink-700/50 font-mono tracking-widest">{label}</div>
      <div className="stat-number text-xl text-ink-900">{value}</div>
    </div>
  );
}
