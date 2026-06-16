import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  List,
  Radar,
  Tag,
  Activity,
} from 'lucide-react';

const navItems = [
  { to: '/', label: '数据总览', icon: LayoutDashboard, en: 'OVERVIEW' },
  { to: '/tenders', label: '招标列表', icon: List, en: 'TENDERS' },
  { to: '/sync', label: '同步中心', icon: Radar, en: 'SYNC' },
  { to: '/keywords', label: '关键词', icon: Tag, en: 'KEYWORDS' },
];

export function Sidebar() {
  const loc = useLocation();
  return (
    <aside className="w-[220px] shrink-0 h-screen sticky top-0 border-r border-ink-900/10 bg-paper-50/40 backdrop-blur z-10 flex flex-col">
      <div className="px-6 py-6 border-b border-ink-900/10">
        <div className="text-eyebrow">BIOMED · TENDER</div>
        <div className="text-display text-2xl mt-1 leading-none">拾贝招标</div>
        <div className="text-[11px] text-ink-700/60 mt-2 font-mono tracking-wider">
          JS · ZJ · SH · AH
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((it) => {
          const active =
            it.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(it.to);
          return (
            <NavLink
              key={it.to}
              to={it.to}
              className={`group flex items-center gap-3 px-3 py-2.5 text-sm border-l-2 transition-all duration-200 ${
                active
                  ? 'border-vermilion-500 bg-ink-900/5 text-ink-900'
                  : 'border-transparent text-ink-700/70 hover:text-ink-900 hover:border-ink-900/30'
              }`}
            >
              <it.icon size={16} strokeWidth={1.4} />
              <span className="flex-1 font-serif tracking-wide">{it.label}</span>
              <span className="text-[9px] font-mono text-ink-700/40 group-hover:text-ink-700/70">
                {it.en}
              </span>
            </NavLink>
          );
        })}
      </nav>
      <div className="px-6 py-4 border-t border-ink-900/10">
        <div className="flex items-center gap-2 text-[11px] text-ink-700/60 font-mono">
          <Activity size={12} className="text-bronze-500" />
          <span>v1.0 · 每日 08:00 同步</span>
        </div>
        <div className="mt-1 text-[10px] text-ink-700/40 font-mono">
          Asia/Shanghai · {new Date().getFullYear()}
        </div>
      </div>
    </aside>
  );
}
