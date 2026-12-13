'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Palette, Copy, Download, Upload, Eye, Ruler, Monitor, Image as ImageIcon,
} from 'lucide-react';
import type { DesignConfig } from '@/lib/designData';
import {
  chinaColors, japanColors, cssNamedColors, webSafePalette, screenSizes,
} from '@/lib/designData';

/* ---------------- 颜色基础工具 ---------------- */

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [0, 0, 0];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function rgbToCmyk(r: number, g: number, b: number): [number, number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return [0, 0, 0, 100];
  const c = (1 - rn - k) / (1 - k), m = (1 - gn - k) / (1 - k), y = (1 - bn - k) / (1 - k);
  return [c * 100, m * 100, y * 100, k * 100];
}

function luminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const l1 = luminance(...a), l2 = luminance(...b);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------------- 组件 ---------------- */

export default function DesignTool({ config }: { config: DesignConfig }) {
  switch (config.kind) {
    case 'table': return <TableTool config={config} />;
    case 'webSafe': return <WebSafeTool />;
    case 'palette': return <PaletteTool />;
    case 'colorConvert': return <ColorConvertTool />;
    case 'colorMix': return <ColorMixTool />;
    case 'contrast': return <ContrastTool />;
    case 'css': return <CssTool config={config} />;
    case 'pxem': return <PxEmTool base={config.baseFontSize || 16} />;
    case 'pixel': return <PixelTool />;
    case 'viewport': return <ViewportTool />;
    case 'pickColor': return <PickColorTool />;
    case 'radiusImage': return <RadiusImageTool />;
    case 'appIcon': return <AppIconTool sizes={config.sizes || [16, 32, 48, 64, 128, 180, 256, 512, 1024]} />;
    case 'placeholder': return <PlaceholderTool />;
    default: return null;
  }
}

function CopyBtn({ text }: { text: string }) {
  return (
    <button className="btn" style={{ padding: '2px 8px', fontSize: 12 }} onClick={() => navigator.clipboard.writeText(text)}>
      <Copy size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />复制
    </button>
  );
}

/* 色表 */
function TableTool({ config }: { config: DesignConfig }) {
  const rows = config.rows || [];
  const isColor = config.columns?.[0]?.includes('颜色') || rows.some((r) => /^#[0-9A-Fa-f]{6}$/.test(r[1] || ''));
  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>{(config.columns || []).map((c, i) => <th key={i}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j}>
                    {isColor && /^#[0-9A-Fa-f]{6}$/.test(cell) ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 16, height: 16, background: cell, borderRadius: 4, border: '1px solid rgba(0,0,0,.15)', display: 'inline-block' }} />
                        <code>{cell}</code>
                      </span>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">共 {rows.length} 条记录，数据内置，浏览器本地展示。</p>
    </div>
  );
}

/* 216 网页安全色 */
function WebSafeTool() {
  const [filter, setFilter] = useState('');
  const list = useMemo(() => webSafePalette.filter((c) => !filter || c.toLowerCase().includes(filter.toLowerCase())), [filter]);
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>WEB 安全色共 216 种：RGB 三个通道各取 00 / 33 / 66 / 99 / CC / FF 组合，任何浏览器与显示器上都能稳定还原。</p>
      <label className="panel-label">筛选 HEX</label>
      <input className="field" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="例如 #33" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(74px, 1fr))', gap: 6, marginTop: 10 }}>
        {list.map((hex) => (
          <button
            key={hex}
            onClick={() => navigator.clipboard.writeText(hex)}
            title={`点击复制 ${hex}`}
            style={{ border: '1px solid rgba(0,0,0,.12)', borderRadius: 6, padding: 0, overflow: 'hidden', cursor: 'pointer', background: '#fff' }}
          >
            <span style={{ display: 'block', height: 34, background: hex }} />
            <span style={{ display: 'block', fontSize: 11, padding: '3px 0', fontFamily: 'monospace' }}>{hex}</span>
          </button>
        ))}
      </div>
      <p className="hint">显示 {list.length} / 216 种。</p>
    </div>
  );
}

/* 调色板 */
function PaletteTool() {
  const [base, setBase] = useState('#4f46e5');
  const [rgb] = hexToRgb(base);
  const [h, s, l] = rgbToHsl(...hexToRgb(base));
  const tones = [-40, -20, 0, 20, 40].map((d) => {
    const nl = Math.max(0, Math.min(100, l + d));
    const c = hslToRgb(h, s, nl);
    return { label: d === 0 ? '基准色' : d > 0 ? `亮 ${d}%` : `暗 ${Math.abs(d)}%`, hex: rgbToHex(...c) };
  });
  const comp = hslToRgb(h + 180, s, l);
  const ana = hslToRgb(h + 30, s, l);
  const ana2 = hslToRgb(h - 30, s, l);
  const tri = hslToRgb(h + 120, s * 0.8, l);
  return (
    <div className="tool-panel">
      <label className="panel-label">基准色</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="color" value={base} onChange={(e) => setBase(e.target.value)} style={{ width: 56, height: 36 }} />
        <input className="field" value={base} onChange={(e) => setBase(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </div>
      <p className="hint">HSL：{Math.round(h)}° / {Math.round(s)}% / {Math.round(l)}%</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8, marginTop: 10 }}>
        {tones.map((t) => (
          <div key={t.label} style={{ border: '1px solid rgba(0,0,0,.12)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ height: 54, background: t.hex }} />
            <div style={{ padding: '4px 6px', fontSize: 12 }}>{t.label}<br /><code>{t.hex}</code></div>
          </div>
        ))}
      </div>
      <h4 style={{ margin: '14px 0 6px' }}>衍生色</h4>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          ['互补色', rgbToHex(...comp)],
          ['邻近色 +30°', rgbToHex(...ana)],
          ['邻近色 -30°', rgbToHex(...ana2)],
          ['三角配色', rgbToHex(...tri)],
        ].map(([n, hex]) => (
          <div key={n} style={{ textAlign: 'center', fontSize: 12 }}>
            <div style={{ width: 64, height: 44, background: hex, borderRadius: 6, border: '1px solid rgba(0,0,0,.12)' }} />
            <div>{n}</div><code>{hex}</code>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 颜色值转换 */
function ColorConvertTool() {
  const [text, setText] = useState('#4f46e5');
  const parsed = useMemo(() => parseColor(text), [text]);
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>支持 HEX、RGB、RGBA、HSL 输入，例如 #4f46e5、rgb(79,70,229)、hsl(243,75%,59%)。</p>
      <label className="panel-label">颜色值</label>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="#4f46e5" style={{ fontFamily: 'monospace' }} />
      {parsed && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0' }}>
            <span style={{ width: 56, height: 56, borderRadius: 10, background: parsed.hex, border: '1px solid rgba(0,0,0,.15)' }} />
            <div>
              <div style={{ fontSize: 13 }}>HEX：<code>{parsed.hex}</code></div>
              <div style={{ fontSize: 13 }}>RGB：<code>{parsed.rgb}</code></div>
            </div>
          </div>
          <table className="data-table">
            <tbody>
              <tr><td>RGBA</td><td><code>{parsed.rgba}</code></td><td>HSL</td><td><code>{parsed.hsl}</code></td></tr>
              <tr><td>HSLA</td><td><code>{parsed.hsla}</code></td><td>CMYK</td><td><code>{parsed.cmyk}</code></td></tr>
              <tr><td>RGB 十进制</td><td><code>{parsed.rgbDec}</code></td><td>相对亮度</td><td><code>{parsed.lum}</code></td></tr>
            </tbody>
          </table>
          <div className="btn-row"><CopyBtn text={parsed.hex} /><CopyBtn text={parsed.rgb} /><CopyBtn text={parsed.hsl} /><CopyBtn text={parsed.cmyk} /></div>
        </>
      )}
    </div>
  );
}

function parseColor(text: string) {
  const t = text.trim();
  let rgb: [number, number, number] | null = null;
  let alpha = 1;
  if (/^#/.test(t)) {
    rgb = hexToRgb(t);
  } else {
    const m = t.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const p = m[1].split(',').map((x) => parseFloat(x.trim()));
      rgb = [p[0] || 0, p[1] || 0, p[2] || 0];
      if (p.length > 3) alpha = p[3];
    } else {
      const h = t.match(/hsla?\(([^)]+)\)/i);
      if (h) {
        const p = h[1].split(',').map((x) => parseFloat(x.trim()));
        rgb = hslToRgb(p[0] || 0, p[1] || 0, p[2] || 0);
        if (p.length > 3) alpha = p[3];
      }
    }
  }
  if (!rgb) return null;
  const [r, g, b] = rgb;
  const [hh, ss, ll] = rgbToHsl(r, g, b);
  const [c, m, y, k] = rgbToCmyk(r, g, b);
  return {
    hex: rgbToHex(r, g, b),
    rgb: `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`,
    rgba: `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`,
    hsl: `hsl(${Math.round(hh)}, ${Math.round(ss)}%, ${Math.round(ll)}%)`,
    hsla: `hsla(${Math.round(hh)}, ${Math.round(ss)}%, ${Math.round(ll)}%, ${alpha})`,
    cmyk: `cmyk(${Math.round(c)}%, ${Math.round(m)}%, ${Math.round(y)}%, ${Math.round(k)}%)`,
    rgbDec: `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`,
    lum: luminance(r, g, b).toFixed(4),
  };
}

/* 混合 / 反色 / 中间色 */
function ColorMixTool() {
  const [c1, setC1] = useState('#4f46e5');
  const [c2, setC2] = useState('#06b6d4');
  const [ratio, setRatio] = useState(50);
  const a = hexToRgb(c1), b = hexToRgb(c2);
  const mix: [number, number, number] = [a[0] + (b[0] - a[0]) * (ratio / 100), a[1] + (b[1] - a[1]) * (ratio / 100), a[2] + (b[2] - a[2]) * (ratio / 100)];
  const inverse = rgbToHex(255 - a[0], 255 - a[1], 255 - a[2]);
  const between = rgbToHex((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return (
    <div className="tool-panel">
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[[c1, setC1, '颜色 1'], [c2, setC2, '颜色 2']].map(([v, set, label]: any) => (
          <div key={label}>
            <label className="panel-label">{label}</label>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="color" value={v} onChange={(e) => set(e.target.value)} style={{ width: 48, height: 34 }} />
              <input className="field" value={v} onChange={(e) => set(e.target.value)} style={{ width: 110, fontFamily: 'monospace' }} />
            </div>
          </div>
        ))}
      </div>
      <label className="panel-label">混合比例：颜色 1 占 {ratio}%</label>
      <input type="range" min={0} max={100} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} style={{ width: '100%' }} />
      <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        {[['混合色', rgbToHex(...mix)], ['反色（颜色 1）', inverse], ['中间色', between]].map(([n, hex]) => (
          <div key={n} style={{ textAlign: 'center', fontSize: 12 }}>
            <div style={{ width: 90, height: 60, background: hex, borderRadius: 8, border: '1px solid rgba(0,0,0,.12)' }} />
            <div>{n}</div><code>{hex}</code>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 对比度 */
function ContrastTool() {
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const a = hexToRgb(fg), b = hexToRgb(bg);
  const ratio = contrastRatio(a, b);
  const grade = ratio >= 7 ? 'AAA（正文最佳）' : ratio >= 4.5 ? 'AA（正文合格）' : ratio >= 3 ? 'AA Large（仅大字）' : '不合格';
  return (
    <div className="tool-panel">
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[[fg, setFg, '文字颜色'], [bg, setBg, '背景颜色']].map(([v, set, label]: any) => (
          <div key={label}>
            <label className="panel-label">{label}</label>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="color" value={v} onChange={(e) => set(e.target.value)} style={{ width: 48, height: 34 }} />
              <input className="field" value={v} onChange={(e) => set(e.target.value)} style={{ width: 110, fontFamily: 'monospace' }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, padding: 20, background: bg, color: fg, borderRadius: 8, fontSize: 18 }}>
        示例文字：The quick brown fox jumps over the lazy dog. 示例文字效果预览
      </div>
      <table className="data-table" style={{ marginTop: 10 }}>
        <tbody>
          <tr><td>对比度</td><td><code>{ratio.toFixed(2)} : 1</code></td><td>等级</td><td>{grade}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

/* CSS 调试器 */
function CssTool({ config }: { config: DesignConfig }) {
  const type = config.cssType || 'shadow';
  const [v, setV] = useState<Record<string, string>>({
    x: '4', y: '4', blur: '12', spread: '0', color: 'rgba(79,70,229,0.35)', radius: '16',
    angle: '90', from: '#4f46e5', to: '#06b6d4', scale: '1.05', rotate: '15deg', tx: '0', ty: '20',
    width: '2', stroke: '#4f46e5',
  });
  const set = (k: string, val: string) => setV((s) => ({ ...s, [k]: val }));
  const num = (k: string) => v[k] || '0';

  let css = '';
  let preview = <div style={{ width: 160, height: 90, background: 'linear-gradient(135deg,#eef2ff,#faf5ff)', borderRadius: 12 }} />;
  const label = (k: string, text: string, unit = 'px') => (
    <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
      {text}（{num(k)}{unit}）
      <input className="field" type="number" value={num(k)} onChange={(e) => set(k, e.target.value)} style={{ width: 90, marginLeft: 6 }} />
    </label>
  );
  const textField = (k: string, text: string) => (
    <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
      {text}
      <input className="field" value={num(k)} onChange={(e) => set(k, e.target.value)} style={{ width: 170, marginLeft: 6, fontFamily: 'monospace' }} />
    </label>
  );
  const colorField = (k: string, text: string) => (
    <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
      {text}
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(num(k)) ? num(k) : '#4f46e5'} onChange={(e) => set(k, e.target.value)} style={{ width: 44, height: 26, verticalAlign: 'middle', marginLeft: 6 }} />
    </label>
  );

  if (type === 'shadow' || type === 'textShadow') {
    css = type === 'shadow'
      ? `box-shadow: ${num('x')}px ${num('y')}px ${num('blur')}px ${num('spread')}px ${num('color')};`
      : `text-shadow: ${num('x')}px ${num('y')}px ${num('blur')}px ${num('color')};`;
    preview = (
      <div style={{ padding: 18, background: '#f8fafc', borderRadius: 10 }}>
        <div style={{
          width: 150, height: 70, background: '#fff', borderRadius: 10,
          boxShadow: type === 'shadow' ? `${num('x')}px ${num('y')}px ${num('blur')}px ${num('spread')}px ${num('color')}` : 'none',
          textShadow: type === 'textShadow' ? `${num('x')}px ${num('y')}px ${num('blur')}px ${num('color')}` : 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600,
        }}>预览</div>
      </div>
    );
  } else if (type === 'textStroke') {
    css = `-webkit-text-stroke: ${num('width')}px ${num('stroke')}; color: transparent;`;
    preview = (
      <div style={{ padding: 18, background: '#f8fafc', borderRadius: 10 }}>
        <div style={{ fontSize: 30, fontWeight: 800, WebkitTextStroke: `${num('width')}px ${num('stroke')}`, color: 'transparent' }}>描边文字</div>
      </div>
    );
  } else if (type === 'radius') {
    css = `border-radius: ${num('radius')}px;`;
    preview = (
      <div style={{ padding: 18, background: '#f8fafc', borderRadius: 10 }}>
        <div style={{ width: 150, height: 90, background: 'linear-gradient(135deg,#4f46e5,#06b6d4)', borderRadius: `${num('radius')}px` }} />
      </div>
    );
  } else if (type === 'gradient') {
    css = `background: linear-gradient(${num('angle')}deg, ${num('from')}, ${num('to')});`;
    preview = (
      <div style={{ padding: 18, background: '#f8fafc', borderRadius: 10 }}>
        <div style={{ width: 180, height: 90, borderRadius: 10, background: `linear-gradient(${num('angle')}deg, ${num('from')}, ${num('to')})` }} />
      </div>
    );
  } else {
    css = `transform: translate(${num('tx')}px, ${num('ty')}px) rotate(${num('rotate')}) scale(${num('scale')});`;
    preview = (
      <div style={{ padding: 18, background: '#f8fafc', borderRadius: 10 }}>
        <div style={{ width: 120, height: 70, background: '#4f46e5', borderRadius: 8, transform: `translate(${num('tx')}px, ${num('ty')}px) rotate(${num('rotate')}) scale(${num('scale')})` }} />
      </div>
    );
  }

  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 240px' }}>
          {(type === 'shadow' || type === 'textShadow') && (<>{label('x', '水平偏移')}{label('y', '垂直偏移')}{label('blur', '模糊半径')}{type === 'shadow' && label('spread', '扩散距离')}{colorField('color', '阴影颜色')}</>)}
          {type === 'textStroke' && (<>{label('width', '描边宽度')}{colorField('stroke', '描边颜色')}</>)}
          {type === 'radius' && label('radius', '圆角半径')}
          {type === 'gradient' && (<>{label('angle', '渐变角度', 'deg')}{colorField('from', '起始色')}{colorField('to', '结束色')}</>)}
          {type === 'transform' && (<>{label('tx', '水平位移')}{label('ty', '垂直位移')}{textField('rotate', '旋转角度')}{textField('scale', '缩放倍数')}</>)}
        </div>
        <div style={{ flex: '1 1 240px' }}>
          <div style={{ marginBottom: 8, fontSize: 13, fontWeight: 600 }}><Eye size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />效果预览</div>
          {preview}
        </div>
      </div>
      <label className="panel-label">CSS 代码</label>
      <textarea className="field" readOnly value={css} style={{ minHeight: 60, fontFamily: 'monospace' }} />
      <div className="btn-row"><CopyBtn text={css} /></div>
    </div>
  );
}

/* PX / EM */
function PxEmTool({ base }: { base: number }) {
  const [px, setPx] = useState(16);
  const [root, setRoot] = useState(base);
  const em = px / root;
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>em 相对于父元素字号，rem 相对于根元素 html 字号。</p>
      <label className="panel-label">PX 值：{px}px</label>
      <input className="field" type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} />
      <label className="panel-label">基准字号（根元素）：{root}px</label>
      <input className="field" type="number" value={root} onChange={(e) => setRoot(Number(e.target.value))} />
      <table className="data-table" style={{ marginTop: 10 }}>
        <tbody>
          <tr><td>rem</td><td><code>{em.toFixed(4)}rem</code></td><td>em（相对 {root}px）</td><td><code>{em.toFixed(4)}em</code></td></tr>
          <tr><td>pt</td><td><code>{((px * 72) / 96).toFixed(2)}pt</code></td><td>相对 16px 的百分比</td><td><code>{((px / 16) * 100).toFixed(1)}%</code></td></tr>
        </tbody>
      </table>
    </div>
  );
}

/* 像素与物理尺寸 */
function PixelTool() {
  const [px, setPx] = useState(1000);
  const [dpi, setDpi] = useState(300);
  const inch = px / dpi;
  return (
    <div className="tool-panel">
      <label className="panel-label">像素数：{px}px</label>
      <input className="field" type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} />
      <label className="panel-label">分辨率 DPI：{dpi}</label>
      <input className="field" type="number" value={dpi} onChange={(e) => setDpi(Number(e.target.value))} />
      <table className="data-table" style={{ marginTop: 10 }}>
        <tbody>
          <tr><td>英寸</td><td><code>{inch.toFixed(2)} in</code></td><td>厘米</td><td><code>{(inch * 2.54).toFixed(2)} cm</code></td></tr>
          <tr><td>毫米</td><td><code>{(inch * 25.4).toFixed(1)} mm</code></td><td>常见印刷 300dpi</td><td><code>{(px / 300).toFixed(2)} 英寸</code></td></tr>
        </tbody>
      </table>
    </div>
  );
}

/* 视口尺寸检测 */
function ViewportTool() {
  const [info, setInfo] = useState({ w: 0, h: 0, sw: 0, sh: 0, dpr: 1 });
  useMemo(() => {
    if (typeof window === 'undefined') return;
    const upd = () => setInfo({
      w: window.innerWidth, h: window.innerHeight,
      sw: window.screen.width, sh: window.screen.height,
      dpr: window.devicePixelRatio,
    });
    upd();
    window.addEventListener('resize', upd);
    return () => window.removeEventListener('resize', upd);
  }, []);
  const br = screenSizes.find((s) => {
    const min = parseInt(s[1], 10);
    return info.w >= min && (s[1].includes('~') ? info.w <= parseInt(s[1].split('~')[1], 10) : true);
  });
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>当前浏览器视口与屏幕参数（调整窗口大小会实时更新）。</p>
      <table className="data-table">
        <tbody>
          <tr><td>视口宽度</td><td><code>{info.w}px</code></td><td>视口高度</td><td><code>{info.h}px</code></td></tr>
          <tr><td>屏幕分辨率</td><td><code>{info.sw}×{info.sh}</code></td><td>设备像素比</td><td><code>{info.dpr}</code></td></tr>
          <tr><td>断点归属</td><td colSpan={3}>{br ? `${br[0]}（${br[1]}）· ${br[2]}` : '未知'}</td></tr>
        </tbody>
      </table>
      <h4 style={{ margin: '12px 0 6px' }}>常用媒体查询断点</h4>
      <table className="data-table">
        <thead><tr><th>名称</th><th>宽度</th><th>典型设备</th><th>写法</th></tr></thead>
        <tbody>{screenSizes.map((s, i) => <tr key={i}><td>{s[0]}</td><td>{s[1]}</td><td>{s[2]}</td><td><code>{s[3]}</code></td></tr>)}</tbody>
      </table>
    </div>
  );
}

/* 图片取色 */
function PickColorTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [picked, setPicked] = useState<string>('');
  const onFile = async (f: File) => {
    const url = URL.createObjectURL(f);
    const image = new window.Image();
    image.onload = () => { setImg(image); draw(image); };
    image.src = url;
  };
  const draw = (image: HTMLImageElement) => {
    const c = canvasRef.current;
    if (!c) return;
    const max = 600;
    const scale = Math.min(1, max / Math.max(image.width, image.height));
    c.width = Math.round(image.width * scale);
    c.height = Math.round(image.height * scale);
    c.getContext('2d')?.drawImage(image, 0, 0, c.width, c.height);
  };
  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const d = c.getContext('2d')?.getImageData(x, y, 1, 1).data;
    if (d) setPicked(rgbToHex(d[0], d[1], d[2]));
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>上传图片后点击任意位置即可取色。</p>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <canvas ref={canvasRef} onClick={onClick} style={{ maxWidth: '100%', marginTop: 10, cursor: 'crosshair', borderRadius: 8 }} />
      {picked && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <span style={{ width: 32, height: 32, background: picked, borderRadius: 6, border: '1px solid rgba(0,0,0,.15)' }} />
          <code>{picked}</code>
          <CopyBtn text={picked} />
        </div>
      )}
    </div>
  );
}

/* 圆角图片制作 */
function RadiusImageTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [radius, setRadius] = useState(24);
  const [size, setSize] = useState(512);
  const render = (image: HTMLImageElement, r: number, s: number) => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = s; c.height = s;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, s, s);
    ctx.save();
    ctx.beginPath();
    const rad = Math.min(r, s / 2);
    ctx.moveTo(rad, 0);
    ctx.arcTo(s, 0, s, s, rad);
    ctx.arcTo(s, s, 0, s, rad);
    ctx.arcTo(0, s, 0, 0, rad);
    ctx.arcTo(0, 0, s, 0, rad);
    ctx.closePath();
    ctx.clip();
    const scale = Math.max(s / image.width, s / image.height);
    const w = image.width * scale, h = image.height * scale;
    ctx.drawImage(image, (s - w) / 2, (s - h) / 2, w, h);
    ctx.restore();
  };
  const onFile = (f: File) => {
    const url = URL.createObjectURL(f);
    const image = new window.Image();
    image.onload = () => { setImg(image); render(image, radius, size); };
    image.src = url;
  };
  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `rounded-${size}.png`;
      a.click();
    });
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>上传方形图片，生成带圆角的透明 PNG（头像 / 图标常用）。</p>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        <label style={{ fontSize: 13 }}>圆角 {radius}px
          <input type="range" min={0} max={256} value={radius} onChange={(e) => { setRadius(Number(e.target.value)); if (img) render(img, Number(e.target.value), size); }} />
        </label>
        <label style={{ fontSize: 13 }}>尺寸 {size}px
          <input type="number" value={size} onChange={(e) => { const s = Number(e.target.value); setSize(s); if (img) render(img, radius, s); }} style={{ width: 80, marginLeft: 6 }} />
        </label>
        <button className="btn btn-primary" onClick={download} disabled={!img}><Download size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />下载 PNG</button>
      </div>
      <canvas ref={canvasRef} style={{ marginTop: 10, maxWidth: '100%', borderRadius: 8 }} />
    </div>
  );
}

/* 应用图标多尺寸生成 */
function AppIconTool({ sizes }: { sizes: number[] }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [pad, setPad] = useState(10);
  const onFile = (f: File) => {
    const url = URL.createObjectURL(f);
    const image = new window.Image();
    image.onload = () => setImg(image);
    image.src = url;
  };
  const make = (s: number): string | null => {
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const inset = (s * pad) / 100 / 2;
    const scale = Math.min((s - inset * 2) / img.width, (s - inset * 2) / img.height);
    const w = img.width * scale, h = img.height * scale;
    ctx.drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
    return c.toDataURL('image/png');
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>上传 1024×1024 的方形图标，一键生成各平台常用尺寸 PNG。</p>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <label style={{ display: 'block', fontSize: 13, margin: '10px 0' }}>留白比例：{pad}%
        <input type="range" min={0} max={30} value={pad} onChange={(e) => setPad(Number(e.target.value))} style={{ marginLeft: 10, verticalAlign: 'middle' }} />
      </label>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {sizes.map((s) => {
          const url = img ? make(s) : null;
          return (
            <div key={s} style={{ textAlign: 'center', fontSize: 12 }}>
              {url ? (
                <a href={url} download={`icon-${s}.png`} title="点击下载">
                  <img src={url} alt={`${s}px`} style={{ width: 72, height: 72, objectFit: 'contain', border: '1px solid rgba(0,0,0,.12)', borderRadius: 8 }} />
                </a>
              ) : (
                <div style={{ width: 72, height: 72, border: '1px dashed rgba(0,0,0,.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ImageIcon size={20} />
                </div>
              )}
              <div>{s}×{s}</div>
            </div>
          );
        })}
      </div>
      <p className="hint">点击图标即可下载对应尺寸的 PNG。</p>
    </div>
  );
}

/* 占位图片生成 */
function PlaceholderTool() {
  const [text, setText] = useState('图片占位');
  const [w, setW] = useState(800);
  const [h, setH] = useState(600);
  const [bg, setBg] = useState('#e2e8f0');
  const [fg, setFg] = useState('#64748b');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" fill="${fg}" font-family="sans-serif" font-size="${Math.max(14, Math.round(h / 12))}" text-anchor="middle" dominant-baseline="middle">${text.replace(/[<>&]/g, '')}</text><text x="50%" y="${h / 2 + Math.max(16, Math.round(h / 12))}" fill="${fg}" opacity="0.7" font-family="monospace" font-size="${Math.max(11, Math.round(h / 24))}" text-anchor="middle">${w} × ${h}</text></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return (
    <div className="tool-panel">
      <label className="panel-label">占位文字</label>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} />
      <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
        <label style={{ fontSize: 13 }}>宽 <input className="field" type="number" value={w} onChange={(e) => setW(Number(e.target.value))} style={{ width: 90 }} /></label>
        <label style={{ fontSize: 13 }}>高 <input className="field" type="number" value={h} onChange={(e) => setH(Number(e.target.value))} style={{ width: 90 }} /></label>
        <label style={{ fontSize: 13 }}>背景 <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ width: 44, verticalAlign: 'middle' }} /></label>
        <label style={{ fontSize: 13 }}>文字 <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ width: 44, verticalAlign: 'middle' }} /></label>
      </div>
      <img src={url} alt="placeholder" style={{ maxWidth: '100%', marginTop: 10, borderRadius: 8, border: '1px solid rgba(0,0,0,.1)' }} />
      <div className="btn-row">
        <a className="btn btn-primary" href={url} download={`placeholder-${w}x${h}.svg`}><Download size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />下载 SVG</a>
        <CopyBtn text={svg} />
      </div>
    </div>
  );
}

export { chinaColors, japanColors, cssNamedColors };
