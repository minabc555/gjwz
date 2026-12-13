'use client';

import { useMemo, useState } from 'react';

export default function TextCounter() {
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    const chars = text.length;
    const chinese = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const words = (text.match(/[a-zA-Z0-9]+/g) || []).length;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const noSpace = text.replace(/\s/g, '').length;
    return { chars, chinese, words, lines, noSpace };
  }, [text]);

  const items = [
    ['总字符数', stats.chars],
    ['不含空格', stats.noSpace],
    ['中文字数', stats.chinese],
    ['英文/数字词', stats.words],
    ['行数', stats.lines],
  ] as const;

  return (
    <>
      <label className="panel-label">输入文本</label>
      <textarea className="field" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="粘贴或输入文字，实时统计" style={{ minHeight: 220 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12, marginTop: 18 }}>
        {items.map(([label, value]) => (
          <div key={label} style={{ background: 'var(--bg)', borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{value}</div>
          </div>
        ))}
      </div>
    </>
  );
}
