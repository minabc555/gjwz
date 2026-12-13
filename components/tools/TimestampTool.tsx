'use client';

import { useState } from 'react';

export default function TimestampTool() {
  const [ts, setTs] = useState(String(Math.floor(Date.now() / 1000)));
  const [dateStr, setDateStr] = useState('');
  const [result, setResult] = useState('');

  const tsToDate = () => {
    const n = Number(ts.trim());
    if (!n || Number.isNaN(n)) { setResult('请输入合法时间戳'); return; }
    const ms = String(n).length <= 10 ? n * 1000 : n;
    setResult(new Date(ms).toLocaleString('zh-CN', { hour12: false }));
  };

  const dateToTs = () => {
    const ms = new Date(dateStr).getTime();
    if (Number.isNaN(ms)) { setResult('日期格式无法解析'); return; }
    setResult(`秒：${Math.floor(ms / 1000)}\n毫秒：${ms}`);
  };

  return (
    <>
      <label className="panel-label">时间戳转日期</label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input className="field" style={{ width: 'auto', flex: 1, minWidth: 200 }} value={ts}
          onChange={(e) => setTs(e.target.value)} placeholder="秒或毫秒时间戳" />
        <button className="btn btn-primary" onClick={tsToDate}>转换</button>
      </div>

      <label className="panel-label" style={{ marginTop: 22 }}>日期转时间戳</label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input className="field" style={{ width: 'auto', flex: 1, minWidth: 200 }}
          value={dateStr} onChange={(e) => setDateStr(e.target.value)}
          placeholder="2026-12-12 19:00:00" />
        <button className="btn btn-primary" onClick={dateToTs}>转换</button>
      </div>

      {result && <><label className="panel-label" style={{ marginTop: 22 }}>结果</label>
        <div style={{ background: 'var(--primary-soft)', borderRadius: 10, padding: '12px 16px', whiteSpace: 'pre-line' }}>{result}</div></>}
      <p className="hint">按本机时区显示，10 位按秒、13 位按毫秒处理。</p>
    </>
  );
}
