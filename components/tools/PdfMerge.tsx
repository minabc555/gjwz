'use client';

import { useState } from 'react';

/**
 * PDF 合并：使用 pdf-lib 在浏览器本地完成。
 * 这个库约 300KB，dynamic import 后独立分包；若换成 FFmpeg.wasm 这类更大的，
 * 就把 wasm 文件放 R2，用 fetch(r2Url(key)) 懒加载（见 lib/site.ts 的 r2Url）。
 */
export default function PdfMerge() {
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const merge = async () => {
    if (files.length < 2) { setMsg('请至少选择两个 PDF 文件'); return; }
    setBusy(true);
    setMsg('正在合并…');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const merged = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      const blob = new Blob([out as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged.pdf';
      a.click();
      URL.revokeObjectURL(url);
      setMsg(`合并完成，共 ${files.length} 个文件，已开始下载`);
    } catch (e) {
      setMsg('合并失败：' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <span className="privacy-note">文件仅在本地浏览器处理，不上传服务器</span>
      <label className="panel-label">选择多个 PDF（按顺序合并）</label>
      <input type="file" accept="application/pdf" multiple className="field"
        onChange={(e) => { setFiles(Array.from(e.target.files || [])); setMsg(''); }} />
      {files.length > 0 && (
        <ol style={{ margin: '12px 0', paddingLeft: 22, color: 'var(--muted)', fontSize: 13 }}>
          {files.map((f, i) => <li key={i}>{f.name} · {(f.size / 1024).toFixed(0)} KB</li>)}
        </ol>
      )}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={merge} disabled={busy}>
          {busy ? '处理中…' : '合并并下载'}
        </button>
      </div>
      <div className="status-line status-ok">{msg}</div>
    </>
  );
}
