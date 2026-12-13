'use client';

import { useState, useEffect } from 'react';
import QRCode from 'qrcode';

export default function QrcodeTool() {
  const [text, setText] = useState('https://example.com');
  const [size, setSize] = useState(240);
  const [fg, setFg] = useState('#1f2329');
  const [bg, setBg] = useState('#ffffff');
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!text.trim()) { setDataUrl(''); return; }
    let cancelled = false;
    QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      color: { dark: fg, light: bg },
      errorCorrectionLevel: 'M',
    }).then((url) => { if (!cancelled) setDataUrl(url); }).catch(() => {});
    return () => { cancelled = true; };
  }, [text, size, fg, bg]);

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'qrcode.png';
    a.click();
  };

  return (
    <>
      <label className="panel-label">内容（文字或网址）</label>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="输入内容" />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16 }}>
        <div>
          <label className="panel-label">尺寸</label>
          <select className="field" style={{ width: 120 }} value={size} onChange={(e) => setSize(Number(e.target.value))}>
            <option value={160}>160 px</option>
            <option value={240}>240 px</option>
            <option value={360}>360 px</option>
            <option value={512}>512 px</option>
          </select>
        </div>
        <div>
          <label className="panel-label">前景色</label>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ width: 64, height: 42, border: 'none', background: 'none' }} />
        </div>
        <div>
          <label className="panel-label">背景色</label>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ width: 64, height: 42, border: 'none', background: 'none' }} />
        </div>
      </div>
      <div style={{ textAlign: 'center', marginTop: 20 }}>
        {dataUrl ? <img src={dataUrl} alt="二维码" style={{ maxWidth: '100%' }} /> : <p className="hint">输入内容后自动生成</p>}
      </div>
      {dataUrl && <div className="btn-row" style={{ justifyContent: 'center' }}>
        <button className="btn btn-primary" onClick={download}>下载 PNG</button>
      </div>}
      <p className="hint">二维码在浏览器本地生成，内容不会发送出去。</p>
    </>
  );
}
