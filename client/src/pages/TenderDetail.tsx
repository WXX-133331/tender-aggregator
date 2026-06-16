import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { type Tender, REGION_META } from '@shared/types';
import { highlight } from '../components/TenderCard';
import { ArrowLeft, ExternalLink, Building2, CalendarDays, Coins, FileText } from 'lucide-react';

export default function TenderDetail() {
  const { id } = useParams<{ id: string }>();
  const [tender, setTender] = useState<Tender | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getTender(id)
      .then((t) => {
        if (!t) setNotFound(true);
        else setTender(t);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-10">
        <div className="card-paper p-8 animate-pulse">
          <div className="h-3 w-24 bg-ink-900/10" />
          <div className="h-8 w-3/4 bg-ink-900/10 mt-4" />
          <div className="h-3 w-1/2 bg-ink-900/10 mt-3" />
        </div>
      </div>
    );
  }

  if (notFound || !tender) {
    return (
      <div className="p-10 text-center">
        <div className="text-display text-3xl">404</div>
        <p className="text-ink-700/60 mt-2">该招标不存在或已下架。</p>
        <Link to="/tenders" className="btn-ghost mt-6 inline-flex">
          <ArrowLeft size={14} /> 返回列表
        </Link>
      </div>
    );
  }

  const meta = REGION_META[tender.region];

  return (
    <div className="p-6 md:p-10 max-w-5xl">
      <Link to="/tenders" className="inline-flex items-center gap-2 text-xs text-ink-700/60 hover:text-vermilion-500 font-mono">
        <ArrowLeft size={12} /> 返回列表
      </Link>

      <article className="card-paper p-8 mt-5 relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-1"
          style={{ background: meta.color }}
        />
        <div className="text-eyebrow mt-2" style={{ color: meta.color }}>
          {meta.full}
          {tender.isCoreMatch ? (
            <span className="ml-2 bg-vermilion-500/15 text-vermilion-600 px-2 py-0.5 rounded text-[11px]">
              ★ 核心匹配
            </span>
          ) : (
            <span className="ml-2 bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded text-[11px]">
              ○ 医疗/实验室相关
            </span>
          )}
        </div>
        <h1 className="text-display text-3xl md:text-4xl mt-3 leading-tight">
          {highlight(tender.title, tender.matchedKeywords)}
        </h1>

        <div className="hairline my-6" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <Field icon={<CalendarDays size={14} />} label="发布日期">
            <span className="stat-number">{tender.publishDate}</span>
          </Field>
          {tender.amount && (
            <Field icon={<Coins size={14} />} label="预算金额">
              <span className="stat-number text-bronze-500">{tender.amount}</span>
            </Field>
          )}
          {tender.buyer && (
            <Field icon={<Building2 size={14} />} label="采购方">
              {tender.buyer}
            </Field>
          )}
        </div>

        <div className="mt-6">
          <div className="text-eyebrow mb-2">MATCHED · 命中关键词</div>
          <div className="flex flex-wrap gap-1.5">
            {tender.matchedKeywords.map((k) => (
              <span key={k} className="tag-kw">{k}</span>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <div className="text-eyebrow mb-2 flex items-center gap-2">
            <FileText size={12} /> 公告摘要
          </div>
          <p className="text-base text-ink-800/90 leading-loose">
            {tender.summary}
          </p>
        </div>

        <div className="hairline my-6" />

        <div className="flex items-center justify-between text-xs font-mono text-ink-700/60">
          <div>
            来源 · {tender.source}
          </div>
          <div>
            抓取于 · {tender.fetchedAt.replace('T', ' ').slice(0, 19)}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={tender.url}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost inline-flex"
          >
            进入官网 <ExternalLink size={14} />
          </a>
          <a
            href={`https://www.baidu.com/s?wd=${encodeURIComponent(tender.title + ' 政府采购')}`}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost inline-flex"
          >
            去百度搜索 <ExternalLink size={14} />
          </a>
          <button
            className="btn-ghost inline-flex"
            onClick={() => {
              navigator.clipboard.writeText(tender.title);
              alert('标题已复制到剪贴板');
            }}
          >
            复制标题（用于搜索）
          </button>
        </div>
      </article>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-eyebrow text-ink-700/50">
        {icon} {label}
      </div>
      <div className="mt-1 text-ink-900 font-serif">{children}</div>
    </div>
  );
}
