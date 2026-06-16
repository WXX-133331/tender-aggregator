import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { CORE_KEYWORDS, type KeywordItem } from '@shared/types';
import { Sparkles, Info } from 'lucide-react';

export default function KeywordsPage() {
  const [items, setItems] = useState<KeywordItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listKeywords()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 md:p-10 max-w-4xl space-y-8">
      <div>
        <div className="text-eyebrow">KEYWORDS · 关键词管理</div>
        <h1 className="text-display text-3xl md:text-4xl mt-2">关键词库</h1>
        <p className="text-ink-700/70 mt-1 text-sm">
          四个内置关键词为核心筛选维度，由 GitHub Actions 每天抓取命中公告。
        </p>
      </div>

      <div className="card-paper p-4 border-l-4 border-l-bronze-500 flex items-start gap-3">
        <Info size={16} className="text-bronze-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-ink-700/80">
          静态部署版本不支持在线修改关键词。如需调整，请编辑
          <code className="mx-1 px-1.5 py-0.5 bg-ink-900/5 font-mono text-xs">shared/types.ts</code>
          中 <code className="px-1.5 py-0.5 bg-ink-900/5 font-mono text-xs">CORE_KEYWORDS</code> 数组，提交后 Actions 会在下次同步时生效。
        </div>
      </div>

      <div className="card-paper p-5">
        <div className="text-eyebrow flex items-center gap-1.5">
          <Sparkles size={12} /> CORE · 内置
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {CORE_KEYWORDS.map((k) => (
            <span key={k} className="tag-kw">
              {k}
            </span>
          ))}
        </div>
      </div>

      <div className="card-paper p-5">
        <div className="text-eyebrow">CUSTOM · 自定义（只读）</div>

        <div className="hairline my-4" />

        {loading ? (
          <div className="text-sm text-ink-700/50 font-mono animate-pulse">加载中…</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-ink-700/40">暂无自定义关键词</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-eyebrow border-b border-ink-900/10">
                <th className="py-2">关键词</th>
                <th className="py-2">类型</th>
                <th className="py-2">状态</th>
              </tr>
            </thead>
            <tbody>
              {items.map((k) => (
                <tr key={k.name} className="border-b border-ink-900/5">
                  <td className="py-3 font-serif tracking-wide">{k.name}</td>
                  <td className="py-3 text-xs font-mono text-ink-700/60">
                    {k.isCore ? 'CORE' : 'CUSTOM'}
                  </td>
                  <td className="py-3">
                    {k.enabled ? (
                      <span className="text-emerald-700 text-xs">● 启用</span>
                    ) : (
                      <span className="text-ink-700/40 text-xs">○ 停用</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
