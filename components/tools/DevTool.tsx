'use client';

import { useState } from 'react';
import { Terminal, Copy, Trash2, Play } from 'lucide-react';
import { devRunners, type DevField } from '@/lib/devMap';
import type { DevConfig } from '@/lib/devTools';

export default function DevTool({ config }: { config: DevConfig & { fields?: DevField[] } }) {
  const [input, setInput] = useState('');
  const [extra, setExtra] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const f of config.fields || []) v[f.key] = f.default ?? '';
    return v;
  });
  const [output, setOutput] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (key: string) => {
    setBusy(true);
    try {
      const fn = devRunners[key];
      if (!fn) throw new Error('功能未实现');
      const res = await fn(input, extra);
      setOutput(res);
      setMsg('');
    } catch (e) {
      setMsg('处理失败：' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setMsg('结果已复制到剪贴板');
  };

  const clear = () => { setInput(''); setOutput(''); setMsg(''); };

  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      {(config.fields || []).length > 0 && (
        <div className="calc-grid" style={{ marginBottom: 10 }}>
          {(config.fields || []).map((f) => (
            <label key={f.key} className="calc-field">
              <span className="calc-field-label">{f.label}</span>
              {f.type === 'select' ? (
                <select className="field" value={extra[f.key] ?? ''} onChange={(e) => setExtra((s) => ({ ...s, [f.key]: e.target.value }))}>
                  {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input
                  className="field"
                  type={f.type === 'number' ? 'number' : 'text'}
                  value={extra[f.key] ?? ''}
                  onChange={(e) => setExtra((s) => ({ ...s, [f.key]: e.target.value }))}
                />
              )}
            </label>
          ))}
        </div>
      )}
      {!config.noInput && (
        <>
          <label className="panel-label">{config.inputLabel || '输入内容'}</label>
          <textarea
            className="field"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={config.placeholder || '在这里粘贴或输入内容…'}
            style={{ minHeight: (config.rows || 8) * 22, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}
          />
        </>
      )}
      <div className="btn-row">
        {config.actions.map((a) => (
          <button key={a.key} className="btn btn-primary" onClick={() => run(a.key)} disabled={busy}>
            <Play size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />{a.label}
          </button>
        ))}
        <button className="btn" onClick={copy} disabled={!output}><Copy size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />复制结果</button>
        <button className="btn" onClick={clear}><Trash2 size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />清空</button>
      </div>
      {msg && <div className="status-line status-ok">{msg}</div>}
      <label className="panel-label"><Terminal size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />{config.outputLabel || '输出结果'}</label>
      <textarea
        className="field"
        value={output}
        readOnly
        placeholder="结果会显示在这里"
        style={{ minHeight: (config.rows || 10) * 22, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}
      />
      <p className="hint">全程在浏览器本地处理，你的数据不会上传到任何服务器。</p>
    </div>
  );
}
