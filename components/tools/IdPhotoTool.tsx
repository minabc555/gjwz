'use client';

import { useRef, useState } from 'react';
import { Upload, Download, IdCard, Camera } from 'lucide-react';

type Bg = 'white' | 'blue' | 'red';

/** 证件照排版尺寸（毫米） */
const SIZES: Record<string, { w: number; h: number; label: string }> = {
  '1寸': { w: 25, h: 35, label: '一寸 25×35mm' },
  '2寸': { w: 35, h: 49, label: '二寸 35×49mm' },
  '小1寸': { w: 22, h: 32, label: '小一寸 22×32mm' },
  '小2寸': { w: 33, h: 48, label: '小二寸 33×48mm' },
  '护照': { w: 33, h: 48, label: '护照 33×48mm' },
  '简历': { w: 25, h: 35, label: '简历照 25×35mm' },
};

const BG_COLOR: Record<Bg, string> = { white: '#ffffff', blue: '#438edb', red: '#d94442' };

export default function IdPhotoTool() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [bg, setBg] = useState<Bg>('white');
  const [sizeKey, setSizeKey] = useState('1寸');
  const [count, setCount] = useState(8);
  const [result, setResult] = useState('');
  const [msg, setMsg] = useState('');

  const load = (f: File) => {
    setFile(f);
    setMsg(`已选择：${f.name}`);
    const r = new FileReader();
    r.onload = (e) => { setPreview(String(e.target?.result)); setResult(''); };
    r.readAsDataURL(f);
  };

  const process = () => {
    if (!preview) { setMsg('请先选择照片'); return; }
    const img = new Image();
    img.onload = () => {
      const size = SIZES[sizeKey];
      // 按 300dpi 计算像素
      const px = (mm: number) => Math.round((mm / 25.4) * 300);
      const pw = px(size.w), ph = px(size.h);
      // 排版：单张 + 多张排版
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d')!;

      const drawOne = (cx: number, cy: number, cw: number, ch: number) => {
        ctx.save();
        ctx.fillStyle = BG_COLOR[bg];
        ctx.fillRect(cx, cy, cw, ch);
        // 按人像比例居中裁切（头肩构图，取上部 80%）
        const sw = img.naturalWidth, sh = img.naturalHeight;
        const targetAR = cw / ch;
        let sw2 = sw, sh2 = sw / targetAR;
        if (sh2 > sh) { sh2 = sh; sw2 = sh * targetAR; }
        const sx = (sw - sw2) / 2;
        const sy = Math.max(0, (sh - sh2) * 0.15);
        ctx.drawImage(img, sx, sy, sw2, sh2, cx, cy, cw, ch);
        ctx.restore();
      };

      if (count <= 1) {
        c.width = pw; c.height = ph;
        drawOne(0, 0, pw, ph);
      } else {
        // 6 寸相纸 152×102mm @300dpi
        const paperW = px(152), paperH = px(102);
        const gap = Math.round(px(2));
        const cols = Math.max(1, Math.floor((paperW - gap) / (pw + gap)));
        const rows = Math.max(1, Math.floor((paperH - gap) / (ph + gap)));
        c.width = paperW; c.height = paperH;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, paperW, paperH);
        let n = 0;
        for (let r = 0; r < rows && n < count; r++) {
          for (let cc = 0; cc < cols && n < count; cc++) {
            drawOne(gap + cc * (pw + gap), gap + r * (ph + gap), pw, ph);
            ctx.strokeStyle = '#c8ccd2';
            ctx.lineWidth = 1;
            ctx.strokeRect(gap + cc * (pw + gap) + 0.5, gap + r * (ph + gap) + 0.5, pw - 1, ph - 1);
            n++;
          }
        }
      }
      setResult(c.toDataURL('image/png'));
      setMsg(`已生成 ${size.label}${count > 1 ? ` × ${count} 张排版` : ''}`);
    };
    img.src = preview;
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    a.download = `idphoto-${sizeKey}.png`;
    a.click();
  };

  return (
    <>
      <div className="notice">
        <h3>证件照制作</h3>
        <p>上传正面照，选择尺寸与底色，一键生成标准排版。图像在浏览器本地处理，不上传服务器。</p>
      </div>

      <div className="dropzone" onClick={() => document.getElementById('id-input')?.click()} style={{ cursor: 'pointer' }}>
        <div className="dz-icon"><IdCard size={24} /></div>
        <h3>{preview ? '点击更换照片' : '选择正面照片'}</h3>
        <p>建议使用纯色背景、正面免冠照</p>
        <input id="id-input" type="file" accept="image/*" hidden
          onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
      </div>

      <div className="param-grid" style={{ margin: '12px 0' }}>
        <label className="param">
          <span>尺寸</span>
          <select value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>
            {Object.entries(SIZES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
        <label className="param">
          <span>底色</span>
          <select value={bg} onChange={(e) => setBg(e.target.value as Bg)}>
            <option value="white">白色</option>
            <option value="blue">蓝色</option>
            <option value="red">红色</option>
          </select>
        </label>
        <label className="param">
          <span>排版张数</span>
          <input type="number" min={1} max={30} value={count} onChange={(e) => setCount(+e.target.value || 1)} />
        </label>
      </div>

      <div className="btn-row">
        <button className="btn btn-primary" onClick={process} disabled={!preview}>
          <Camera size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />生成证件照
        </button>
        <button className="btn" onClick={download} disabled={!result}>
          <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载 PNG
        </button>
      </div>

      {msg && <div className="status-line status-ok">{msg}</div>}

      {(preview || result) && (
        <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: 12, marginTop: 16 }}>
          {preview && (
            <div>
              <label className="panel-label">原图</label>
              <img src={preview} alt="原图" style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          )}
          {result && (
            <div>
              <label className="panel-label">结果</label>
              <img src={result} alt="结果" style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          )}
        </div>
      )}
    </>
  );
}
