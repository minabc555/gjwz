'use client';

import { useState } from 'react';

export default function ImageCompress() {
  const [file, setFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState(200);
  const [result, setResult] = useState<{ url: string; size: number } | null>(null);
  const [msg, setMsg] = useState('');

  const compress = () => {
    if (!file) { setMsg('请先选择图片'); return; }
    const img = new Image();
    const srcUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);

      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const targetBytes = targetKb * 1024;
      let quality = 0.92;
      let dataUrl = canvas.toDataURL(type, quality);

      // 逐步降质量逼近目标体积（Canvas 压缩，纯本地）
      for (let i = 0; i < 12 && bytesOf(dataUrl) > targetBytes && quality > 0.1; i++) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL(type, quality);
      }
      setResult({ url: dataUrl, size: bytesOf(dataUrl) });
      setMsg(`压缩完成：${(bytesOf(dataUrl) / 1024).toFixed(0)} KB（质量 ${Math.round(quality * 100)}%）`);
      URL.revokeObjectURL(srcUrl);
    };
    img.src = srcUrl;
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `compressed.${result.url.includes('png') ? 'png' : 'jpg'}`;
    a.click();
  };

  return (
    <>
      <span className="privacy-note">文件仅在本地浏览器处理，不上传服务器</span>
      <label className="panel-label">选择图片</label>
      <input type="file" accept="image/*" className="field"
        onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); setMsg(''); }} />
      <div style={{ marginTop: 14 }}>
        <label className="panel-label">目标体积：{targetKb} KB</label>
        <input type="range" min={50} max={1000} step={50} value={targetKb}
          onChange={(e) => setTargetKb(Number(e.target.value))} style={{ width: '100%' }} />
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={compress}>开始压缩</button>
        {result && <button className="btn" onClick={download}>下载图片</button>}
      </div>
      <div className="status-line status-ok">{msg}</div>
      {result && <div style={{ textAlign: 'center' }}>
        <img src={result.url} alt="压缩预览" style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 8 }} />
      </div>}
    </>
  );
}

function bytesOf(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4);
}
