import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { REGION_META, type Region } from '@shared/types';
import { ArrowUpRight, Building2, Coins, CalendarDays } from 'lucide-react';
import type { Tender } from '@shared/types';

interface Props {
  tender: Tender;
  compact?: boolean;
  index?: number;
}

export function TenderCard({ tender, compact = false, index = 0 }: Props) {
  const meta = REGION_META[tender.region];
  return (
    <Link
      to={`/tenders/${tender.id}`}
      className="group relative block card-paper p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl animate-slideUp"
      style={{ animationDelay: `${index * 30}ms`, opacity: 0 }}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5"
        style={{ background: meta.color }}
      />
      <div className="pl-3">
        <div className="flex items-center gap-2 text-[11px] font-mono text-ink-700/50">
          <span className="tracking-widest" style={{ color: meta.color }}>
            {meta.short} · {meta.name.toUpperCase()}
          </span>
          <span>·</span>
          <span className="flex items-center gap-1">
            <CalendarDays size={11} />
            {tender.publishDate}
          </span>
          {tender.isCoreMatch ? (
            <>
              <span>·</span>
              <span className="bg-vermilion-500/15 text-vermilion-600 px-1.5 py-0.5 rounded font-medium">
                ★ 核心匹配
              </span>
            </>
          ) : (
            <>
              <span>·</span>
              <span className="bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded font-medium">
                ○ 医疗/实验室相关
              </span>
            </>
          )}
          {tender.amount && (
            <>
              <span>·</span>
              <span className="flex items-center gap-1 text-bronze-500">
                <Coins size={11} />
                {tender.amount}
              </span>
            </>
          )}
        </div>
        <h3 className="text-display text-lg md:text-xl mt-2 leading-snug text-ink-900 group-hover:text-vermilion-600 transition-colors">
          {highlight(tender.title, tender.matchedKeywords)}
        </h3>

        {!compact && (
          <p className="mt-2 text-sm text-ink-700/80 line-clamp-2 leading-relaxed">
            {tender.summary}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          {tender.buyer && (
            <span className="flex items-center gap-1 text-ink-700/70">
              <Building2 size={12} className="text-ink-700/40" />
              {tender.buyer}
            </span>
          )}
          <div className="flex items-center gap-1.5">
            {tender.matchedKeywords.map((k) => (
              <span key={k} className="tag-kw">
                {k}
              </span>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1 text-ink-700/50 group-hover:text-vermilion-500 transition-colors">
            <span className="font-mono text-[11px]">{tender.source}</span>
            <ArrowUpRight size={12} />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function highlight(text: string, kws: string[]) {
  if (!kws.length) return text;
  const re = new RegExp(`(${kws.map(escape).join('|')})`, 'g');
  const parts = text.split(re);
  return parts.map((p, i) =>
    kws.includes(p) ? (
      <mark
        key={i}
        className="bg-vermilion-500/15 text-vermilion-600 px-0.5 font-medium"
      >
        {p}
      </mark>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function Timeline({ tenders }: { tenders: Tender[] }) {
  // 按日期分组
  const groups = new Map<string, Tender[]>();
  for (const t of tenders) {
    const k = t.publishDate;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(t);
  }
  const days = [...groups.keys()].sort((a, b) => (a < b ? 1 : -1));

  return (
    <div className="relative pl-8">
      <div className="absolute left-3 top-0 bottom-0 w-px bg-ink-900/15" />
      {days.map((d) => (
        <div key={d} className="mb-8">
          <div className="flex items-center gap-3 -ml-1">
            <div className="w-2.5 h-2.5 rounded-full bg-vermilion-500 ring-4 ring-paper-50" />
            <div className="text-eyebrow">{dayjs(d).format('YYYY · MM · DD')}</div>
            <div className="text-eyebrow text-ink-700/40">· {groups.get(d)!.length} 条</div>
          </div>
          <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {groups.get(d)!.map((t, i) => (
              <TenderCard key={t.id} tender={t} index={i} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
