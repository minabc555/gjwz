'use client';

import { useState } from 'react';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

export default function Md2Html() {
  const [md, setMd] = useState('# 标题\n\n这是一段 **粗体** 和 `代码`。\n\n- 列表项一\n- 列表项二');
  const [html, setHtml] = useState('');

  const convert = () => setHtml(marked.parse(md) as string);
  const copy = () => html && navigator.clipboard.writeText(html);

  return (
    <>
      <label className="panel-label">Markdown 输入</label>
      <textarea className="field" value={md} onChange={(e) => setMd(e.target.value)} />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={convert}>转换为 HTML</button>
        {html && <button className="btn" onClick={copy}>复制 HTML</button>}
      </div>
      <label className="panel-label">HTML 输出</label>
      <textarea className="field" value={html} readOnly placeholder="点击转换生成 HTML" />
    </>
  );
}
