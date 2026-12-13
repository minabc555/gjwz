'use client';

import { useState } from 'react';
import { Search, Copy } from 'lucide-react';
import { strokeCount, charsWithStroke, textStrokeCount, avgStroke, strokeDistribution } from '@/lib/strokeData';

export default function StrokeTool() {
  const [text, setText] = useState('');
  const [strokeQuery, setStrokeQuery] = useState('');
  const [copied, setCopied] = useState('');

  const chars = [...text].filter((c) => c.trim());
  const known = chars.filter((c) => strokeCount(c) > 0);
  const total = textStrokeCount(text);
  const avg = avgStroke(text);
  const dist = strokeDistribution(text);
  const maxCount = dist.length ? Math.max(...dist.map((d) => d.count)) : 1;

  const q = Number(strokeQuery);
  const matched = q >= 1 && q <= 30 ? charsWithStroke(q) : [];

  const copy = async (s: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(s);
      setCopied(tag);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      /* 忽略剪贴板不可用 */
    }
  };

  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>
        输入中文即可查询每个汉字的总笔画数，数据源自 Unicode Unihan 字形标准（覆盖 2 万余字）。
      </p>

      <label className="panel-label">
        <Search size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
        待查询文字
      </label>
      <textarea
        className="field"
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ minHeight: 110, fontSize: 20, lineHeight: 1.8 }}
        placeholder="例如：永和九年岁在癸丑暮春之初"
      />

      {chars.length > 0 && (
        <>
          <div className="calc-result" style={{ marginTop: 14 }}>
            <div className="calc-row">
              <span>总笔画数</span>
              <strong style={{ fontSize: 20, color: '#4f46e5' }}>{total}</strong>
            </div>
            <div className="calc-row">
              <span>字符数 / 已收录</span>
              <strong>
                {chars.length} / {known.length}
              </strong>
            </div>
            <div className="calc-row">
              <span>平均笔画</span>
              <strong>{avg ? avg.toFixed(2) : '—'}</strong>
            </div>
          </div>

          <label className="panel-label" style={{ marginTop: 16 }}>
            逐字笔画
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {chars.map((c, i) => {
              const n = strokeCount(c);
              return (
                <button
                  key={c + i}
                  className="btn"
                  onClick={() => copy(`${c}：${n} 画`, 'c' + i)}
                  title={n ? '点击复制' : '未收录'}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 54, gap: 2 }}
                >
                  <span style={{ fontSize: 22 }}>{c}</span>
                  <span style={{ fontSize: 12, color: n ? '#4f46e5' : '#9ca3af' }}>
                    {n ? n + ' 画' : '未收录'}
                  </span>
                  {copied === 'c' + i && <span style={{ fontSize: 10, color: '#16a34a' }}>已复制</span>}
                </button>
              );
            })}
          </div>

          {dist.length > 0 && (
            <>
              <label className="panel-label" style={{ marginTop: 16 }}>
                笔画分布
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {dist.map((d) => (
                  <div key={d.strokes} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 44, fontSize: 12, color: '#6b7280' }}>{d.strokes} 画</span>
                    <div style={{ flex: 1, height: 10, background: '#f1f5f9', borderRadius: 5, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${(d.count / maxCount) * 100}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg,#4f46e5,#06b6d4)',
                        }}
                      />
                    </div>
                    <span style={{ width: 30, fontSize: 12, textAlign: 'right' }}>{d.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <label className="panel-label" style={{ marginTop: 18 }}>
        按笔画数查字
      </label>
      <input
        type="number"
        min={1}
        max={30}
        value={strokeQuery}
        onChange={(e) => setStrokeQuery(e.target.value)}
        placeholder="输入 1–30 的笔画数"
        style={{ width: 160 }}
      />
      {matched.length > 0 && (
        <>
          <div className="btn-row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => copy(matched.join(''), 'all')}>
              <Copy size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              复制全部（{matched.length} 字）
              {copied === 'all' && <span style={{ marginLeft: 6, color: '#16a34a' }}>已复制</span>}
            </button>
          </div>
          <p className="hint" style={{ lineHeight: 2 }}>
            {matched.join(' ')}
          </p>
        </>
      )}

      <p className="hint">数据来源：Unicode Unihan Database（kTotalStrokes）。全部计算均在浏览器本地完成。</p>
    </div>
  );
}
