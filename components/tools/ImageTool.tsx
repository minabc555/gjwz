'use client';

import { useRef, useState } from 'react';
import { Upload, Download, ImageIcon, Scissors, Layers } from 'lucide-react';

/** 图片处理操作类型 */
export type ImageOp =
  // 单图基础
  | 'toJpg' | 'toPng' | 'toWebp' | 'grayscale' | 'invert'
  | 'blur' | 'rotate90' | 'rotate180' | 'rotate270' | 'mirrorH' | 'mirrorV'
  | 'thumbnail' | 'duotone' | 'sepia' | 'edge' | 'identity'
  // 新增：裁剪与几何
  | 'crop'        // 按比例裁剪
  | 'split'       // 分割成多块
  | 'circular'    // 圆形裁剪
  | 'rounded'     // 圆角
  | 'border'      // 加边框
  | 'perspective' // 透视校正
  // 新增：合成
  | 'watermark'   // 加文字水印
  | 'addText'     // 加文字
  | 'merge'       // 多图拼接（横向）
  | 'grid'        // 多图网格拼接
  // 新增：画质
  | 'sharpen'     // 锐化
  | 'lighten'     // 提亮
  | 'darker'      // 变暗
  | 'mosaic'      // 马赛克
  | 'stripExif';  // 去 EXIF

export interface ImageConfig {
  op: ImageOp;
  label: string;
  note?: string;
  /** 是否需要多张图片 */
  multi?: boolean;
  /** 裁剪比例（crop 用），如 [1,1] */
  ratio?: [number, number];
  /** 分割参数（split 用）：行 x 列 */
  grid?: [number, number];
  /** 默认水印/文字内容 */
  text?: string;
  /** 水印平铺 */
  tile?: boolean;
}

export default function ImageTool({ op, label, note, multi, ratio, grid, text, tile }: ImageConfig) {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [result, setResult] = useState<string>('');
  const [msg, setMsg] = useState('');
  const [extra, setExtra] = useState(text ?? '');
  const [opacity, setOpacity] = useState(0.5);
  const [angle, setAngle] = useState(30);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr = Array.from(list);
    const next = multi ? [...files, ...arr] : arr.slice(0, 1);
    setFiles(next);
    const readers = next.map((f) => new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = (e) => res(String(e.target?.result));
      r.readAsDataURL(f);
    }));
    Promise.all(readers).then((urls) => {
      setPreviews(multi ? urls : urls.slice(0, 1));
      setResult('');
      setMsg(`已选择 ${next.length} 张图片`);
    });
  };

  const removeAt = (i: number) => {
    const nf = files.filter((_, k) => k !== i);
    const np = previews.filter((_, k) => k !== i);
    setFiles(nf); setPreviews(np);
  };

  const process = async () => {
    if (!previews.length) { setMsg('请先选择图片'); return; }
    setMsg('处理中…');
    try {
      const imgs = await Promise.all(previews.map(loadImage));
      const out = await renderOp(op, imgs, { ratio, grid, extra, opacity, angle, tile });
      setResult(out.dataUrl);
      setMsg(`处理完成：${label} → ${out.ext.toUpperCase()}，${out.width}×${out.height}`);
    } catch (e) {
      setMsg(`处理失败：${e instanceof Error ? e.message : '未知错误'}`);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    const ext = result.includes('image/png') ? 'png' : result.includes('image/webp') ? 'webp' : 'jpg';
    a.download = `result.${ext}`;
    a.click();
  };

  const needText = op === 'watermark' || op === 'addText';
  const needOpacity = op === 'watermark';
  const needAngle = op === 'watermark' && tile;

  return (
    <>
      <div className="dropzone" onClick={() => document.getElementById('img-input')?.click()} style={{ cursor: 'pointer' }}>
        <div className="dz-icon">{multi ? <Layers size={24} /> : <Upload size={24} />}</div>
        <h3>{previews.length ? `已选择 ${previews.length} 张，点击继续添加` : multi ? '选择多张图片' : '选择图片'}</h3>
        <p>支持 JPG / PNG / WebP / GIF，本地处理不上传</p>
        <input id="img-input" type="file" accept="image/*" multiple={multi} hidden
          onChange={(e) => e.target.files && loadFiles(e.target.files)} />
      </div>

      {multi && previews.length > 0 && (
        <div className="preview-grid">
          {previews.map((p, i) => (
            <div className="preview-item" key={i}>
              <span className="idx">{i + 1}</span>
              <button className="del" onClick={() => removeAt(i)}>移除</button>
              <img src={p} alt={`图 ${i + 1}`} />
            </div>
          ))}
        </div>
      )}

      {needText && (
        <div className="param-grid" style={{ margin: '12px 0' }}>
          <label className="param" style={{ gridColumn: 'span 2' }}>
            <span>{op === 'watermark' ? '水印文字' : '文字内容'}</span>
            <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="输入要添加的文字" />
          </label>
          {needOpacity && (
            <label className="param">
              <span>透明度 {(opacity * 100).toFixed(0)}%</span>
              <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(+e.target.value)} />
            </label>
          )}
          {needAngle && (
            <label className="param">
              <span>平铺角度 {angle}°</span>
              <input type="range" min={-90} max={90} step={5} value={angle} onChange={(e) => setAngle(+e.target.value)} />
            </label>
          )}
        </div>
      )}

      <div className="btn-row">
        <button className="btn btn-primary" onClick={process} disabled={!previews.length}>
          {multi ? <Layers size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} /> : <ImageIcon size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />}
          {label}
        </button>
        <button className="btn" onClick={download} disabled={!result}>
          <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载结果
        </button>
      </div>

      {msg && <div className="status-line status-ok">{msg}</div>}
      {note && <p className="hint">{note}</p>}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {!multi && previews.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: 12, marginTop: 16 }}>
          <div>
            <label className="panel-label">原图</label>
            <img src={previews[0]} alt="原图" style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, border: '1px solid var(--border)' }} />
          </div>
          {result && (
            <div>
              <label className="panel-label">结果</label>
              <img src={result} alt="结果" style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          )}
        </div>
      )}
      {multi && result && (
        <div style={{ marginTop: 16 }}>
          <label className="panel-label">结果</label>
          <img src={result} alt="结果" style={{ maxWidth: '100%', maxHeight: 460, borderRadius: 8, border: '1px solid var(--border)' }} />
        </div>
      )}

      <p className="hint">所有处理都在你的浏览器内用 Canvas 完成，图片不会上传到服务器。</p>
    </>
  );
}

/* ---------- 内部实现 ---------- */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('图片解码失败'));
    img.src = src;
  });
}

interface Opts {
  ratio?: [number, number];
  grid?: [number, number];
  extra: string;
  opacity: number;
  angle: number;
  tile?: boolean;
}

interface Out { dataUrl: string; ext: string; width: number; height: number }

async function renderOp(op: ImageOp, imgs: HTMLImageElement[], o: Opts): Promise<Out> {
  const base = imgs[0];
  const w = base.naturalWidth, h = base.naturalHeight;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;

  const outMime = (): string => (op === 'toPng' || op === 'circular' || op === 'rounded') ? 'image/png' : op === 'toWebp' ? 'image/webp' : 'image/jpeg';

  switch (op) {
    case 'crop': {
      const [rw, rh] = o.ratio ?? [1, 1];
      const targetAR = rw / rh;
      let cw = w, chh = h;
      if (w / h > targetAR) cw = Math.round(h * targetAR); else chh = Math.round(w / targetAR);
      c.width = cw; c.height = chh;
      ctx.drawImage(base, (w - cw) / 2, (h - chh) / 2, cw, chh, 0, 0, cw, chh);
      break;
    }
    case 'circular': {
      c.width = w; c.height = h;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(base, 0, 0);
      break;
    }
    case 'rounded': {
      const r = Math.round(Math.min(w, h) * 0.08);
      c.width = w; c.height = h;
      roundRect(ctx, 0, 0, w, h, r);
      ctx.clip();
      ctx.drawImage(base, 0, 0);
      break;
    }
    case 'border': {
      const bw = Math.max(4, Math.round(Math.min(w, h) * 0.02));
      c.width = w + bw * 2; c.height = h + bw * 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(base, bw, bw);
      break;
    }
    case 'split': {
      // 分割成 grid 行 x 列块，输出拼接为一张（保留每块原尺寸）
      const [gr, gc] = o.grid ?? [2, 2];
      const bw = Math.floor(w / gc), bh = Math.floor(h / gr);
      c.width = gc * bw; c.height = gr * bh;
      for (let r = 0; r < gr; r++) {
        for (let cc = 0; cc < gc; cc++) {
          ctx.drawImage(base, cc * bw, r * bh, bw, bh, cc * bw, r * bh, bw, bh);
          ctx.strokeStyle = '#d8dde5';
          ctx.strokeRect(cc * bw + 0.5, r * bh + 0.5, bw - 1, bh - 1);
        }
      }
      break;
    }
    case 'merge': {
      // 横向拼接：统一高度
      const targetH = Math.max(...imgs.map((i) => i.naturalHeight));
      const widths = imgs.map((i) => Math.round(i.naturalWidth * (targetH / i.naturalHeight)));
      c.width = widths.reduce((a, b) => a + b, 0); c.height = targetH;
      let x = 0;
      imgs.forEach((im, i) => {
        ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, x, 0, widths[i], targetH);
        x += widths[i];
      });
      break;
    }
    case 'grid': {
      // 网格拼接：3 列
      const cols = 3;
      const rows = Math.ceil(imgs.length / cols);
      const cellW = Math.max(...imgs.map((i) => i.naturalWidth));
      const cellH = Math.max(...imgs.map((i) => i.naturalHeight));
      c.width = cols * cellW; c.height = rows * cellH;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      imgs.forEach((im, i) => {
        const r = Math.floor(i / cols), cc = i % cols;
        ctx.drawImage(im, cc * cellW, r * cellH, im.naturalWidth, im.naturalHeight);
        ctx.strokeStyle = '#e4e8ee';
        ctx.strokeRect(cc * cellW + 0.5, r * cellH + 0.5, cellW - 1, cellH - 1);
      });
      break;
    }
    case 'watermark': {
      c.width = w; c.height = h;
      ctx.drawImage(base, 0, 0);
      const fs = Math.max(16, Math.round(Math.min(w, h) / 16));
      ctx.font = `bold ${fs}px "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = `rgba(255,255,255,${o.opacity})`;
      ctx.textBaseline = 'middle';
      if (o.tile) {
        const rad = (o.angle * Math.PI) / 180;
        ctx.translate(w / 2, h / 2); ctx.rotate(rad);
        const span = Math.hypot(w, h);
        const stepX = fs * 8, stepY = fs * 4;
        for (let y = -span / 2; y < span / 2; y += stepY) {
          for (let x = -span / 2; x < span / 2; x += stepX) {
            ctx.fillText(o.extra, x, y);
          }
        }
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(o.extra, w - 12, h - fs * 0.8);
      }
      break;
    }
    case 'addText': {
      const fs = Math.max(14, Math.round(Math.min(w, h) / 14));
      const lines = o.extra.split('\n');
      c.width = w; c.height = h + lines.length * fs * 1.6;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = '#1f2329';
      ctx.font = `${fs}px "Microsoft YaHei", sans-serif`;
      ctx.textBaseline = 'top';
      lines.forEach((ln, i) => ctx.fillText(ln, 12, h + i * fs * 1.6));
      break;
    }
    case 'sharpen': {
      c.width = w; c.height = h;
      ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h);
      const p = d.data;
      const src = new Uint8ClampedArray(p);
      const K = [0, -1, 0, -1, 5, -1, 0, -1, 0];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          for (let ch = 0; ch < 3; ch++) {
            let v = 0, ki = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                v += src[((y + dy) * w + (x + dx)) * 4 + ch] * K[ki++];
              }
            }
            p[(y * w + x) * 4 + ch] = v < 0 ? 0 : v > 255 ? 255 : v;
          }
        }
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'mosaic': {
      const block = Math.max(4, Math.round(Math.min(w, h) / 60));
      c.width = w; c.height = h;
      ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h);
      const p = d.data;
      const bw = Math.ceil(w / block), bh = Math.ceil(h / block);
      const avg = new Uint8ClampedArray(bw * bh * 3);
      for (let by = 0; by < bh; by++) {
        for (let bx = 0; bx < bw; bx++) {
          let r = 0, g = 0, b = 0, n = 0;
          for (let y = by * block; y < Math.min(h, (by + 1) * block); y++) {
            for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x++) {
              const i = (y * w + x) * 4;
              r += p[i]; g += p[i + 1]; b += p[i + 2]; n++;
            }
          }
          const idx = (by * bw + bx) * 3;
          avg[idx] = r / n; avg[idx + 1] = g / n; avg[idx + 2] = b / n;
        }
      }
      for (let by = 0; by < bh; by++) {
        for (let bx = 0; bx < bw; bx++) {
          const idx = (by * bw + bx) * 3;
          for (let y = by * block; y < Math.min(h, (by + 1) * block); y++) {
            for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x++) {
              const i = (y * w + x) * 4;
              p[i] = avg[idx]; p[i + 1] = avg[idx + 1]; p[i + 2] = avg[idx + 2];
            }
          }
        }
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'lighten':
    case 'darker': {
      c.width = w; c.height = h;
      ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h); const p = d.data;
      const f = op === 'lighten' ? 1.25 : 0.8;
      for (let i = 0; i < p.length; i += 4) {
        p[i] = Math.min(255, p[i] * f);
        p[i + 1] = Math.min(255, p[i + 1] * f);
        p[i + 2] = Math.min(255, p[i + 2] * f);
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'rotate270': {
      c.width = h; c.height = w;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((-90 * Math.PI) / 180);
      ctx.drawImage(base, -w / 2, -h / 2);
      break;
    }
    case 'rotate90':
    case 'rotate180': {
      const angle = op === 'rotate90' ? 90 : 180;
      c.width = angle === 90 ? h : w; c.height = angle === 90 ? w : h;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(base, -w / 2, -h / 2);
      break;
    }
    case 'mirrorH': ctx.translate(w, 0); ctx.scale(-1, 1); ctx.drawImage(base, 0, 0); break;
    case 'mirrorV': ctx.translate(0, h); ctx.scale(1, -1); ctx.drawImage(base, 0, 0); break;
    case 'thumbnail': {
      const scale = Math.min(1, 400 / Math.max(w, h));
      c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      ctx.drawImage(base, 0, 0, c.width, c.height);
      break;
    }
    case 'grayscale': {
      c.width = w; c.height = h; ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h); const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const g = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
        p[i] = p[i + 1] = p[i + 2] = g;
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'invert': {
      c.width = w; c.height = h; ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h); const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i] = 255 - p[i]; p[i + 1] = 255 - p[i + 1]; p[i + 2] = 255 - p[i + 2];
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'duotone': {
      c.width = w; c.height = h; ctx.drawImage(base, 0, 0);
      const d = ctx.getImageData(0, 0, w, h); const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const g = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
        p[i] = g * 0.3; p[i + 1] = g * 0.6; p[i + 2] = Math.min(255, g * 1.1 + 60);
      }
      ctx.putImageData(d, 0, 0);
      break;
    }
    case 'sepia': ctx.filter = 'sepia(100%)'; ctx.drawImage(base, 0, 0); break;
    case 'blur': ctx.filter = 'blur(4px)'; ctx.drawImage(base, 0, 0); break;
    case 'edge': ctx.filter = 'contrast(200%) grayscale(100%)'; ctx.drawImage(base, 0, 0); break;
    default: c.width = w; c.height = h; ctx.drawImage(base, 0, 0);
  }

  const mime = outMime();
  return {
    dataUrl: c.toDataURL(mime, 0.92),
    ext: mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg',
    width: c.width,
    height: c.height,
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
