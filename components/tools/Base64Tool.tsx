'use client';

import { useState } from 'react';

export default function Base64Tool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [msg, setMsg] = useState('');

  // 用 TextEncoder 处理 UTF-8，中文不会乱码
  const encode = () => {
    try {
      const bytes = new TextEncoder().encode(input);
      let bin = '';
      bytes.forEach((b) => { bin += String.fromCharCode(b); });
      setOutput(btoa(bin));
      setMsg('编码完成');
    } catch (e) { setMsg('编码失败：' + (e as Error).message); }
  };

  const decode = () => {
    try {
      const bin = atob(input.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      setOutput(new TextDecoder().decode(bytes));
      setMsg('解码完成');
    } catch (e) { setMsg('解码失败：内容不是合法 Base64'); }
  };

  const copy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setMsg('已复制');
  };

  return (
    <>
      <label className="panel-label">输入文本</label>
      <textarea className="field" value={input} onChange={(e) => setInput(e.target.value)}
        placeholder="输入要编码的文本，或粘贴 Base64 内容" />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={encode}>编码 Base64</button>
        <button className="btn" onClick={decode}>解码 Base64</button>
        <button className="btn" onClick={() => { setInput(''); setOutput(''); setMsg(''); }}>清空</button>
      </div>
      <div className="status-line status-ok">{msg}</div>
      <label className="panel-label">输出结果</label>
      <textarea className="field" value={output} readOnly placeholder="结果会显示在这里" />
      {output && <div className="btn-row"><button className="btn" onClick={copy}>复制结果</button></div>}
      <p className="hint">支持中文等 UTF-8 字符，浏览器本地运算。</p>
    </>
  );
}
