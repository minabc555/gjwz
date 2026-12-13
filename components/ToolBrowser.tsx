'use client';

import { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import ToolCard from './ToolCard';
import { categories, tools } from '@/lib/tools';
import type { CategoryId } from '@/lib/tools';

const HOT_TAGS = ['热门', 'PDF', 'MP3', '图片', '配音'];

export default function ToolBrowser() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter((t) =>
      [t.name, t.description, t.slug, ...t.keywords, t.category]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  return (
    <>
      {/* 渐变 Banner */}
      <div className="hero-banner">
        <span className="hero-tag">300+ 免费在线工具</span>
        <h1>打开即用的在线工具箱</h1>
        <p className="hero-sub">PDF · 音视频 · 图片 · 办公，一站搜索，即开即用</p>
        <form className="hero-search" onSubmit={(e) => e.preventDefault()}>
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索工具，例如 PDF、MP3、配音..."
            aria-label="搜索工具"
          />
          <button type="submit">搜索 <ArrowRight size={15} style={{ verticalAlign: '-2px', marginLeft: 2 }} /></button>
        </form>
        <div className="hero-hot">
          {HOT_TAGS.map((tag) => (
            <button key={tag} onClick={() => setQuery(tag === '热门' ? '' : tag)}>{tag}</button>
          ))}
        </div>
      </div>
      <div className="tip-line"><span className="heart">✦</span> 本站全部工具免费使用，无需注册，打开即用。</div>

      {query.trim() ? (
        <section className="section">
          <div className="section-head">
            <h2>搜索结果</h2>
            <span className="count">{filtered.length} 个工具</span>
          </div>
          {filtered.length ? (
            <div className="tool-grid">
              {filtered.map((t) => <ToolCard key={t.slug} tool={t} />)}
            </div>
          ) : (
            <div className="empty-result">没有找到相关工具，换个关键词试试</div>
          )}
        </section>
      ) : (
        categories.map((cat) => {
          const list = tools.filter((t) =>
            cat.id === 'hot' ? t.featured : t.category === (cat.id as CategoryId)
          );
          if (!list.length) return null;
          return (
            <section className="section" key={cat.id} id={cat.id}>
              <div className="section-head">
                <h2>{cat.name}</h2>
                <span className="count">{list.length} 个</span>
              </div>
              <div className="tool-grid">
                {list.map((t) => <ToolCard key={t.slug} tool={t} />)}
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
