'use client';

import { useState } from 'react';

export default function JsonFormat() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(true);

  const parse = () => {
    if (!input.trim()) { setMsg('请输入 JSON 内容'); setOk(false); return; }
    try {
      const obj = JSON.parse(input);
      setOutput(JSON.stringify(obj, null, 2));
      setMsg('校验通过，已格式化'); setOk(true);
    } catch (e) {
      setMsg('JSON 格式错误：' + (e as Error).message); setOk(false);
    }
  };

  const minify = () => {
    if (!input.trim()) return;
    try {
      setOutput(JSON.stringify(JSON.parse(input)));
      setMsg('已压缩为单行'); setOk(true);
    } catch (e) {
      setMsg('JSON 格式错误：' + (e as Error).message); setOk(false);
    }
  };

  const copy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setMsg('已复制到剪贴板'); setOk(true);
  };

  return (
    <>
      <label className="panel-label">输入 JSON</label>
      <textarea className="field" value={input} onChange={(e) => setInput(e.target.value)}
        placeholder={'{\n  "name": "工具集市",\n  "count": 42\n}'} />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={parse}>格式化 / 校验</button>
        <button className="btn" onClick={minify}>压缩为单行</button>
        <button className="btn" onClick={() => { setInput(''); setOutput(''); setMsg(''); }}>清空</button>
      </div>
      <div className={`status-line ${ok ? 'status-ok' : 'status-err'}`}>{msg}</div>
      <label className="panel-label">输出结果</label>
      <textarea className="field" value={output} readOnly placeholder="结果会显示在这里" />
      {output && <div className="btn-row"><button className="btn" onClick={copy}>复制结果</button></div>}
      <p className="hint">全程在浏览器本地解析，你的数据不会上传到任何服务器。</p>
    </>
  );
}
