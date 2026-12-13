'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { RefTable } from '@/lib/refData';

export default function DataTable({ data }: { data: RefTable }) {
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return data.rows;
    return data.rows.filter((r) => r.join(' ').toLowerCase().includes(kw));
  }, [q, data]);

  return (
    <>
      <div className="notice">
        <h3>{data.title}</h3>
        {data.note && <p>{data.note}</p>}
        <p>共 {data.rows.length} 条数据，可直接在下方搜索框筛选。数据仅供参考。</p>
      </div>
      <div className="header-search" style={{ position: 'relative', margin: '0 0 14px', maxWidth: 360 }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`搜索${data.title}，如 ${data.rows[0]?.[0] ?? ''}`}
          style={{ paddingLeft: 36 }}
          aria-label="搜索表格"
        />
      </div>
      <div className="tool-panel" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>{data.headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>{row.map((c, j) => <td key={j}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty-result">没有匹配的数据</div>}
      </div>
      <p className="hint">数据来源于公开资料整理，仅供参考。本站不上传你的任何查询内容。</p>
    </>
  );
}
