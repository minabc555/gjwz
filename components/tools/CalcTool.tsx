'use client';

import { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import type { CalcConfig, CalcField, CalcResultRow } from '@/lib/calc/types';

function initialValues(config: CalcConfig): Record<string, string> {
  const v: Record<string, string> = {};
  for (const f of config.fields) {
    if (config.defaults && config.defaults[f.key] !== undefined) v[f.key] = config.defaults[f.key];
    else if (f.default !== undefined) v[f.key] = String(f.default);
    else if (f.type === 'select' && f.options?.length) v[f.key] = f.options[0].value;
    else v[f.key] = '';
  }
  return v;
}

export default function CalcTool({ config }: { config: CalcConfig }) {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(config));
  const [rows, setRows] = useState<CalcResultRow[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const setVal = (key: string, val: string) => setValues((s) => ({ ...s, [key]: val }));

  const run = () => {
    setBusy(true);
    try {
      for (const f of config.fields) {
        if (f.required && !values[f.key]) {
          setMsg(`请填写「${f.label}」`);
          setRows([]);
          setBusy(false);
          return;
        }
      }
      const out = config.calc(values);
      const list: CalcResultRow[] = Array.isArray(out)
        ? (out as CalcResultRow[]).map((r) => (typeof r === 'string' ? { label: '', value: r } : r))
        : [{ label: '结果', value: String(out) }];
      setRows(list);
      setMsg('');
    } catch (e) {
      setMsg('计算失败：' + (e as Error).message);
      setRows([]);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setValues(initialValues(config));
    setRows([]);
    setMsg('');
  };

  const resultText = useMemo(
    () => rows.map((r) => (r.label ? `${r.label}：${r.value}` : r.value)).join('\n'),
    [rows]
  );

  const copy = async () => {
    if (!resultText) return;
    await navigator.clipboard.writeText(resultText);
    setMsg('结果已复制到剪贴板');
  };

  const renderField = (f: CalcField) => {
    if (f.type === 'select') {
      return (
        <label key={f.key} className="calc-field">
          <span className="calc-field-label">{f.label}</span>
          <select className="field" value={values[f.key] ?? ''} onChange={(e) => setVal(f.key, e.target.value)}>
            {(f.options || []).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      );
    }
    if (f.type === 'date') {
      return (
        <label key={f.key} className="calc-field">
          <span className="calc-field-label">{f.label}</span>
          <input
            className="field"
            type="date"
            value={values[f.key] ?? ''}
            onChange={(e) => setVal(f.key, e.target.value)}
          />
        </label>
      );
    }
    return (
      <label key={f.key} className="calc-field">
        <span className="calc-field-label">{f.label}{f.unit ? `（${f.unit}）` : ''}</span>
        <input
          className="field"
          type={f.type === 'number' ? 'number' : 'text'}
          value={values[f.key] ?? ''}
          step={f.step ?? (f.type === 'number' ? 'any' : undefined)}
          min={f.min}
          max={f.max}
          placeholder={f.required ? '必填' : '可选'}
          onChange={(e) => setVal(f.key, e.target.value)}
        />
      </label>
    );
  };

  return (
    <div className="tool-panel calc-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      <div className="calc-grid">{config.fields.map(renderField)}</div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={run} disabled={busy}>
          <Calculator size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />开始计算
        </button>
        <button className="btn" onClick={reset}><RotateCcw size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />重置</button>
        <button className="btn" onClick={copy} disabled={!rows.length}>复制结果</button>
      </div>
      {msg && <div className="status-line status-ok">{msg}</div>}
      {rows.length > 0 && (
        <div className="calc-result">
          {rows.map((r, i) => (
            <div key={i} className={r.primary ? 'calc-row calc-row-primary' : 'calc-row'}>
              <span className="calc-row-label">{r.label}</span>
              <span className="calc-row-value">{r.value}</span>
            </div>
          ))}
        </div>
      )}
      {config.note && <p className="hint">{config.note}</p>}
    </div>
  );
}
