'use client';

import { useState } from 'react';
import { runLogic, type ToolAction } from '@/lib/toolLogic';

interface Props {
  actions: ToolAction[];
  placeholder?: string;
  inputLabel?: string;
  outputLabel?: string;
  /** 无输入直接生成的工具（如 UUID、时间） */
  noInput?: boolean;
  rows?: number;
}

export default function GenericTool({
  actions,
  placeholder = '在这里输入内容…',
  inputLabel = '输入内容',
  outputLabel = '处理结果',
  noInput = false,
  rows = 8,
}: Props) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: ToolAction) => {
    setBusy(true);
    try {
      const result = await runLogic(action.key, input);
      setOutput(result.output);
      setMsg(result.msg ? `提示：${result.msg}` : `已完成「${action.label}」`);
    } catch (e) {
      setMsg('处理失败：' + (e as Error).message);
      setOutput('');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setMsg('已复制到剪贴板');
  };

  const clear = () => { setInput(''); setOutput(''); setMsg(''); };

  return (
    <>
      {!noInput && (
        <>
          <label className="panel-label">{inputLabel}</label>
          <textarea
            className="field"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            style={{ minHeight: rows * 22 }}
          />
        </>
      )}
      <div className="btn-row">
        {actions.map((a) => (
          <button key={a.key} className="btn btn-primary" onClick={() => run(a)} disabled={busy}>
            {a.label}
          </button>
        ))}
        <button className="btn" onClick={copy} disabled={!output}>复制结果</button>
        <button className="btn" onClick={clear}>清空</button>
      </div>
      {msg && <div className="status-line status-ok">{msg}</div>}
      <label className="panel-label">{outputLabel}</label>
      <textarea
        className="field"
        value={output}
        readOnly
        placeholder="结果会显示在这里"
        style={{ minHeight: rows * 22 }}
      />
      <p className="hint">全程在浏览器本地处理，你的数据不会上传到任何服务器。</p>
    </>
  );
}
