'use client';

import { useState } from 'react';

export default function UrlEncode() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');

  return (
    <>
      <label className="panel-label">输入文本</label>
      <textarea className="field" value={input} onChange={(e) => setInput(e.target.value)}
        placeholder="https://example.com/搜索?q=中文" />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => setOutput(encodeURIComponent(input))}>编码</button>
        <button className="btn" onClick={() => { try { setOutput(decodeURIComponent(input)); } catch { setOutput('解码失败：内容含非法转义'); } }}>解码</button>
        <button className="btn" onClick={() => { setInput(''); setOutput(''); }}>清空</button>
      </div>
      <label className="panel-label">输出结果</label>
      <textarea className="field" value={output} readOnly placeholder="结果会显示在这里" />
      {output && <div className="btn-row"><button className="btn" onClick={() => navigator.clipboard.writeText(output)}>复制结果</button></div>}
    </>
  );
}
