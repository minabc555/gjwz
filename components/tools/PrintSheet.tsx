'use client';

import { useMemo, useState } from 'react';
import { Printer, Download, Settings2 } from 'lucide-react';

export type SheetKind =
  | 'grid'        // 方格 / 田字格 / 米字格 / 点阵格
  | 'line'        // 横线格（作文纸 / 草稿纸 / 听写本）
  | 'table'       // 表格（课表 / 记录表 / 申请表）
  | 'label'       // 标签（食品留样 / 调味剂 / 姓名卡）
  | 'calendar'    // 日历
  | 'card'        // 卡片式证明 / 申请单
  | 'practice'    // 练习纸（单词表 / 五十音 / 控笔）

export interface SheetConfig {
  kind: SheetKind;
  label: string;
  /** 田字格/方格子数：行、列 */
  rows?: number;
  cols?: number;
  /** 格子内部样式 */
  cellStyle?: 'square' | 'tian' | 'mi' | 'dot' | 'none';
  /** 表格的表头 */
  headers?: string[];
  /** 表格的行数 */
  tableRows?: number;
  /** 标签尺寸（宽 x 高，px） */
  labelSize?: [number, number];
  /** 标签数量 */
  labelCount?: number;
  /** 卡片字段标签 */
  fields?: string[];
  /** 额外说明 */
  note?: string;
  /** 日历年份 */
  year?: number;
  /** 练习纸左栏预填内容（每行一条） */
  preset?: string[];
}

const CELL_PX = 56;

export default function PrintSheet({ config }: { config: SheetConfig }) {
  const [rows, setRows] = useState(config.rows ?? 10);
  const [cols, setCols] = useState(config.cols ?? 10);
  const [tableRows, setTableRows] = useState(config.tableRows ?? 8);
  const [labelCount, setLabelCount] = useState(config.labelCount ?? 12);
  const [labelW, setLabelW] = useState(config.labelSize?.[0] ?? 220);
  const [labelH, setLabelH] = useState(config.labelSize?.[1] ?? 120);
  const [copies, setCopies] = useState(1);
  const [showSettings, setShowSettings] = useState(false);

  const svg = useMemo(() => buildSvg(config, { rows, cols, tableRows, labelCount, labelW, labelH }), [
    config, rows, cols, tableRows, labelCount, labelW, labelH,
  ]);

  const print = () => {
    const w = window.open('', '_blank', 'width=900,height=1000');
    if (!w) { alert('浏览器拦截了打印窗口，请允许弹出窗口后重试。'); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${config.label}</title>
<style>@page{size:A4;margin:12mm}body{margin:0;font-family:"Microsoft YaHei","PingFang SC",sans-serif}
h1{font-size:16px;margin:0 0 8px}svg{width:100%;height:auto}</style></head>
<body><h1>${config.label}</h1>${svg}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  const download = () => {
    const blob = new Blob(
      [`<!doctype html><html><head><meta charset="utf-8"><title>${config.label}</title>
<style>@page{size:A4;margin:12mm}body{margin:0;font-family:"Microsoft YaHei","PingFang SC",sans-serif}
h1{font-size:16px;margin:0 0 8px}svg{width:100%;height:auto}</style></head>
<body><h1>${config.label}</h1>${svg}</body></html>`],
      { type: 'text/html;charset=utf-8' },
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${config.label}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const adjustable =
    config.kind === 'grid' || config.kind === 'line' || config.kind === 'table' ||
    config.kind === 'label' || config.kind === 'practice';

  return (
    <>
      <div className="notice">
        <h3>{config.label}</h3>
        {config.note && <p>{config.note}</p>}
        <p>下方是可预览的打印样式，点「打印」直接出纸，或导出 HTML 后用 Word / PDF 编辑器继续修改。</p>
      </div>

      {adjustable && (
        <>
          <button className="btn" onClick={() => setShowSettings((v) => !v)} style={{ marginBottom: 12 }}>
            <Settings2 size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            {showSettings ? '收起设置' : '调整规格'}
          </button>
          {showSettings && (
            <div className="tool-panel" style={{ marginBottom: 14 }}>
              <div className="param-grid">
                {(config.kind === 'grid' || config.kind === 'line' || config.kind === 'practice') && (
                  <>
                    <label className="param">
                      <span>行数</span>
                      <input type="number" min={1} max={60} value={rows} onChange={(e) => setRows(+e.target.value || 1)} />
                    </label>
                    <label className="param">
                      <span>列数</span>
                      <input type="number" min={1} max={30} value={cols} onChange={(e) => setCols(+e.target.value || 1)} />
                    </label>
                  </>
                )}
                {config.kind === 'table' && (
                  <>
                    <label className="param">
                      <span>行数</span>
                      <input type="number" min={1} max={60} value={tableRows} onChange={(e) => setTableRows(+e.target.value || 1)} />
                    </label>
                    {config.headers && (
                      <label className="param">
                        <span>列数</span>
                        <input value={config.headers.length} readOnly />
                      </label>
                    )}
                  </>
                )}
                {config.kind === 'label' && (
                  <>
                    <label className="param">
                      <span>数量</span>
                      <input type="number" min={1} max={100} value={labelCount} onChange={(e) => setLabelCount(+e.target.value || 1)} />
                    </label>
                    <label className="param">
                      <span>宽(px)</span>
                      <input type="number" min={60} max={600} value={labelW} onChange={(e) => setLabelW(+e.target.value || 60)} />
                    </label>
                    <label className="param">
                      <span>高(px)</span>
                      <input type="number" min={40} max={600} value={labelH} onChange={(e) => setLabelH(+e.target.value || 40)} />
                    </label>
                  </>
                )}
                <label className="param">
                  <span>打印份数</span>
                  <input type="number" min={1} max={20} value={copies} onChange={(e) => setCopies(+e.target.value || 1)} />
                </label>
              </div>
            </div>
          )}
        </>
      )}

      <div className="btn-row">
        <button className="btn btn-primary" onClick={print}>
          <Printer size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />打印
        </button>
        <button className="btn" onClick={download}>
          <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />导出 HTML
        </button>
      </div>

      <div className="sheet-preview" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="hint">打印设置建议：A4 纸、纵向、页边距 12mm 上下、缩放 100%。所有内容均在浏览器本地生成，不上传服务器。</p>
    </>
  );
}

/* ---------- SVG 生成 ---------- */

function buildSvg(
  cfg: SheetConfig,
  p: { rows: number; cols: number; tableRows: number; labelCount: number; labelW: number; labelH: number },
): string {
  switch (cfg.kind) {
    case 'grid': return gridSvg(cfg, p.rows, p.cols);
    case 'line': return lineSvg(cfg, p.rows, p.cols);
    case 'practice': return practiceSvg(cfg, p.rows, p.cols);
    case 'table': return tableSvg(cfg, p.tableRows);
    case 'label': return labelSvg(cfg, p.labelCount, p.labelW, p.labelH);
    case 'calendar': return calendarSvg(cfg.year ?? 2026);
    case 'card': return cardSvg(cfg);
  }
}

function gridSvg(cfg: SheetConfig, rows: number, cols: number): string {
  const style = cfg.cellStyle ?? 'square';
  const w = cols * CELL_PX;
  const h = rows * CELL_PX;
  let cells = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * CELL_PX;
      const y = r * CELL_PX;
      let inner = '';
      if (style === 'tian' || style === 'mi') {
        inner += `<line x1="${x + CELL_PX / 2}" y1="${y}" x2="${x + CELL_PX / 2}" y2="${y + CELL_PX}" stroke="#c9cfd8" stroke-width="1" stroke-dasharray="4 3"/>`;
        inner += `<line x1="${x}" y1="${y + CELL_PX / 2}" x2="${x + CELL_PX}" y2="${y + CELL_PX / 2}" stroke="#c9cfd8" stroke-width="1" stroke-dasharray="4 3"/>`;
      }
      if (style === 'mi') {
        inner += `<line x1="${x}" y1="${y}" x2="${x + CELL_PX}" y2="${y + CELL_PX}" stroke="#c9cfd8" stroke-width="1" stroke-dasharray="4 3"/>`;
        inner += `<line x1="${x + CELL_PX}" y1="${y}" x2="${x}" y2="${y + CELL_PX}" stroke="#c9cfd8" stroke-width="1" stroke-dasharray="4 3"/>`;
      }
      if (style === 'dot') {
        for (let i = 1; i < 4; i++) {
          for (let j = 1; j < 4; j++) {
            inner += `<circle cx="${x + (i * CELL_PX) / 4}" cy="${y + (j * CELL_PX) / 4}" r="1.4" fill="#c9cfd8"/>`;
          }
        }
      }
      cells += `<g>${inner}</g>`;
    }
  }
  const gridLines = `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#5a6472" stroke-width="1.4"/>`;
  const inner = style !== 'dot'
    ? Array.from({ length: cols + 1 }, (_, i) => `<line x1="${i * CELL_PX}" y1="0" x2="${i * CELL_PX}" y2="${h}" stroke="#5a6472" stroke-width="1.2"/>`).join('') +
      Array.from({ length: rows + 1 }, (_, i) => `<line x1="0" y1="${i * CELL_PX}" x2="${w}" y2="${i * CELL_PX}" stroke="#5a6472" stroke-width="1.2"/>`).join('')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${gridLines}${inner}${cells}</svg>`;
}

function lineSvg(cfg: SheetConfig, rows: number, cols: number): string {
  const w = 720;
  const lh = 34;
  const h = rows * lh;
  const margin = 60;
  let lines = '';
  for (let i = 1; i <= rows; i++) {
    const y = i * lh;
    lines += `<line x1="${margin}" y1="${y}" x2="${w - margin}" y2="${y}" stroke="#8a94a3" stroke-width="1"/>`;
  }
  let mid = '';
  for (let i = 1; i <= rows; i++) {
    const y = i * lh - lh / 2;
    mid += `<line x1="${margin}" y1="${y}" x2="${w - margin}" y2="${y}" stroke="#dfe3ea" stroke-width="0.8" stroke-dasharray="3 4"/>`;
  }
  const colsLine = cols > 1
    ? Array.from({ length: cols - 1 }, (_, i) => {
        const x = margin + ((w - margin * 2) / cols) * (i + 1);
        return `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#dfe3ea" stroke-width="0.8" stroke-dasharray="3 4"/>`;
      }).join('')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${mid}${lines}${colsLine}</svg>`;
}

function practiceSvg(cfg: SheetConfig, rows: number, cols: number): string {
  // 单词表 / 五十音：左列提示，右列留空
  const w = 720;
  const rh = 38;
  const h = rows * rh;
  const c1 = 180;
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#5a6472" stroke-width="1.4"/>`;
  out += `<line x1="0" y1="${rh}" x2="${w}" y2="${rh}" stroke="#5a6472" stroke-width="1.4"/>`;
  out += `<line x1="${c1}" y1="0" x2="${c1}" y2="${h}" stroke="#5a6472" stroke-width="1.2"/>`;
  for (let i = 2; i <= rows; i++) {
    out += `<line x1="0" y1="${i * rh}" x2="${w}" y2="${i * rh}" stroke="#8a94a3" stroke-width="1"/>`;
  }
  const preset = cfg.preset;
  if (preset && preset.length) {
    // 预填左栏（如五十音假名）
    preset.slice(0, rows).forEach((txt, i) => {
      const y = (i + 1) * rh - rh * 0.32;
      out += `<text x="8" y="${y}" font-size="15" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">${esc(txt)}</text>`;
    });
  } else {
    out += `<text x="8" y="${rh * 0.66}" font-size="13" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">左栏（原文 / 音标）</text>`;
  }
  out += `<text x="${c1 + 8}" y="${rh * 0.66}" font-size="13" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">右栏（释义 / 书写）</text>`;
  for (let i = 1; i < rows; i++) {
    const y = (i + 1) * rh;
    out += `<line x1="${c1}" y1="${y}" x2="${w}" y2="${y}" stroke="#dfe3ea" stroke-width="0.8" stroke-dasharray="3 4"/>`;
    const x = c1 + ((w - c1) / cols) * 1;
    if (cols > 1) out += `<line x1="${x}" y1="${i * rh}" x2="${x}" y2="${y}" stroke="#dfe3ea" stroke-width="0.8" stroke-dasharray="3 4"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`;
}

function tableSvg(cfg: SheetConfig, rows: number): string {
  const headers = cfg.headers ?? ['项目', '内容', '备注'];
  const n = headers.length;
  const w = 720;
  const rh = 40;
  const h = (rows + 1) * rh;
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#5a6472" stroke-width="1.4"/>`;
  out += `<line x1="0" y1="${rh}" x2="${w}" y2="${rh}" stroke="#5a6472" stroke-width="1.4"/>`;
  for (let c = 1; c < n; c++) {
    const x = (w / n) * c;
    out += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#5a6472" stroke-width="1.1"/>`;
  }
  for (let r = 2; r <= rows; r++) {
    out += `<line x1="0" y1="${r * rh}" x2="${w}" y2="${r * rh}" stroke="#8a94a3" stroke-width="1"/>`;
  }
  headers.forEach((hd, i) => {
    out += `<text x="${(w / n) * i + 8}" y="${rh * 0.68}" font-size="13" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">${esc(hd)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`;
}

function labelSvg(cfg: SheetConfig, count: number, lw: number, lh: number): string {
  const gap = 10;
  const perRow = 3;
  const rows = Math.ceil(count / perRow);
  const w = perRow * lw + (perRow + 1) * gap;
  const h = rows * lh + (rows + 1) * gap;
  let out = '';
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const x = gap + c * (lw + gap);
    const y = gap + r * (lh + gap);
    out += `<rect x="${x}" y="${y}" width="${lw}" height="${lh}" fill="none" stroke="#5a6472" stroke-width="1.3" rx="4"/>`;
    out += `<text x="${x + 10}" y="${y + lh / 2 + 5}" font-size="14" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">${esc(cfg.label)} ${i + 1}</text>`;
    out += `<line x1="${x + 10}" y1="${y + lh - 22}" x2="${x + lw - 10}" y2="${y + lh - 22}" stroke="#dfe3ea" stroke-width="1"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`;
}

function calendarSvg(year: number): string {
  const names = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const w = 700;
  const cell = 48;
  const cellH = 44;
  let out = '';
  let y = 0;
  names.forEach((nm, mi) => {
    const days = new Date(year, mi + 1, 0).getDate();
    const first = new Date(year, mi, 1).getDay();
    const monthH = cellH * 6 + 26;
    out += `<text x="4" y="${y + 18}" font-size="14" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">${year}年${nm}</text>`;
    out += `<rect x="0" y="${y + 22}" width="${w}" height="${monthH - 22}" fill="none" stroke="#8a94a3" stroke-width="1"/>`;
    const cw = w / 7;
    ['日', '一', '二', '三', '四', '五', '六'].forEach((d, i) => {
      out += `<text x="${cw * i + cw / 2 - 5}" y="${y + 38}" font-size="11" fill="#8a94a3" font-family="Microsoft YaHei,sans-serif">${d}</text>`;
    });
    for (let d = 1; d <= days; d++) {
      const idx = first + d - 1;
      const cx = Math.floor(idx / 7);
      const cy = idx % 7;
      const x = cx * cw;
      const yy = y + 44 + cy * cellH;
      out += `<rect x="${x}" y="${yy}" width="${cw}" height="${cellH}" fill="none" stroke="#e4e8ee" stroke-width="0.8"/>`;
      out += `<text x="${x + 6}" y="${yy + 16}" font-size="12" fill="#3b4453" font-family="Microsoft YaHei,sans-serif">${d}</text>`;
    }
    y += monthH;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${y}" width="${w}" height="${y}">${out}</svg>`;
}

function cardSvg(cfg: SheetConfig): string {
  const fields = cfg.fields ?? ['姓名', '日期'];
  const w = 640;
  const rh = 44;
  const h = 120 + fields.length * rh;
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#5a6472" stroke-width="1.6"/>`;
  out += `<text x="${w / 2}" y="46" font-size="20" fill="#2b3442" text-anchor="middle" font-family="Microsoft YaHei,sans-serif">${esc(cfg.label)}</text>`;
  out += `<line x1="30" y1="64" x2="${w - 30}" y2="64" stroke="#8a94a3" stroke-width="1"/>`;
  fields.forEach((f, i) => {
    const y = 64 + (i + 1) * rh;
    out += `<text x="34" y="${y - 10}" font-size="13" fill="#5a6472" font-family="Microsoft YaHei,sans-serif">${esc(f)}</text>`;
    out += `<line x1="${34 + f.length * 14 + 8}" y1="${y - 14}" x2="${w - 40}" y2="${y - 14}" stroke="#b6bec9" stroke-width="1"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`;
}

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
}
