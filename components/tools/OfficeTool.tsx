'use client';

import { useState } from 'react';
import { Upload, Download, FileText, Table, Presentation } from 'lucide-react';
import * as O from '@/lib/office';
import { toSimplified, toTraditional } from '@/lib/zhConvert';
import { textDiff } from '@/lib/devTools';

export type OfficeOp =
  | 'word-text' | 'word-html' | 'word-md' | 'word-info' | 'word-images' | 'word-tables' | 'word-links'
  | 'word-merge' | 'word-watermark' | 'word-compress' | 'word-compare' | 'word-preview' | 'word-image'
  | 'wps2word' | 'fanjian'
  | 'excel-csv' | 'excel-xlsx' | 'excel-merge' | 'excel-split' | 'excel-dedupe' | 'excel-compare'
  | 'excel-images' | 'excel-image' | 'excel-preview' | 'excel-vcf'
  | 'csv-dedupe' | 'csv-xlsx' | 'csv-vcf' | 'csv-html' | 'html2excel'
  | 'ppt-text' | 'ppt-html' | 'ppt-images' | 'ppt-merge' | 'ppt-split' | 'ppt-compress'
  | 'ppt-image' | 'ppt-preview';

export interface OfficeConfig {
  /** 需要几个文件：1=单文件 2=双文件对比 many=多文件合并 */
  files?: 1 | 2 | 'many';
  /** 是否需要文本输入（水印文字 / CSV 内容 / 待转换文本） */
  text?: boolean;
  /** 文本输入区的标签与占位 */
  textLabel?: string;
  textPlaceholder?: string;
  intro?: string;
  accept?: string;
  ops: { key: OfficeOp; label: string }[];
}

const ACC = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function download(content: BlobPart, name: string, type = 'application/octet-stream') {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** 文本绘制为 PNG（浏览器本地渲染） */
async function textToPng(lines: string[], title: string): Promise<Blob> {
  const padding = 40;
  const lineHeight = 34;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('当前浏览器不支持 Canvas');
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  let maxWidth = 320;
  for (const l of lines) maxWidth = Math.max(maxWidth, ctx.measureText(l).width);
  canvas.width = Math.min(2400, Math.ceil(maxWidth + padding * 2));
  const headerH = title ? 76 : 0;
  canvas.height = Math.min(12000, padding * 2 + headerH + lines.length * lineHeight);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#111827';
  c.textBaseline = 'top';
  if (title) {
    c.fillStyle = '#111827';
    c.font = 'bold 26px "Microsoft YaHei", sans-serif';
    c.fillText(title, padding, padding);
    c.strokeStyle = '#e5e7eb';
    c.beginPath();
    c.moveTo(padding, padding + 46);
    c.lineTo(canvas.width - padding, padding + 46);
    c.stroke();
  }
  c.font = '16px "Microsoft YaHei", sans-serif';
  c.fillStyle = '#374151';
  lines.forEach((l, i) => {
    c.fillText(l, padding, padding + headerH + i * lineHeight);
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('图片生成失败'))), 'image/png')
  );
}

/** 二维表格绘制为 PNG */
async function tableToPng(rows: string[][], title: string): Promise<Blob> {
  const padding = 32;
  const rowH = 30;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('当前浏览器不支持 Canvas');
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  const colWidths: number[] = [];
  rows.forEach((r) =>
    r.forEach((c, i) => {
      colWidths[i] = Math.max(colWidths[i] || 80, ctx.measureText(c || '').width + 24);
    })
  );
  const width = Math.min(3000, colWidths.reduce((a, b) => a + b, 0) + padding * 2);
  const headerH = title ? 62 : 0;
  canvas.width = width;
  canvas.height = Math.min(12000, padding * 2 + headerH + rows.length * rowH);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  if (title) {
    c.fillStyle = '#111827';
    c.font = 'bold 22px "Microsoft YaHei", sans-serif';
    c.fillText(title, padding, padding);
  }
  let y = padding + headerH;
  rows.forEach((row, ri) => {
    let x = padding;
    row.forEach((cell, ci) => {
      const w = colWidths[ci] || 80;
      c.fillStyle = ri === 0 ? '#eef2ff' : ri % 2 ? '#fafafa' : '#fff';
      c.fillRect(x, y, w, rowH);
      c.strokeStyle = '#e5e7eb';
      c.strokeRect(x, y, w, rowH);
      c.fillStyle = '#111827';
      c.font = ri === 0 ? 'bold 14px "Microsoft YaHei", sans-serif' : '14px "Microsoft YaHei", sans-serif';
      c.textBaseline = 'middle';
      const t = (cell || '').slice(0, 40);
      c.fillText(t, x + 8, y + rowH / 2);
      x += w;
    });
    y += rowH;
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('图片生成失败'))), 'image/png')
  );
}

export default function OfficeTool({ config }: { config: OfficeConfig }) {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState('');
  const [output, setOutput] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const fileCount = config.files ?? 1;
  const multi = fileCount === 'many' || fileCount === 2;

  const run = async (op: OfficeOp) => {
    setBusy(true);
    setMsg('');
    setOutput('');
    try {
      const needFile = !['fanjian', 'csv-dedupe', 'csv-xlsx', 'csv-vcf', 'csv-html', 'html2excel'].includes(op);
      if (needFile && files.length < (fileCount === 'many' ? 1 : fileCount)) {
        throw new Error(fileCount === 2 ? '请选择两个文件' : fileCount === 'many' ? '请至少选择一个文件' : '请先选择文件');
      }

      switch (op) {
        /* ---------- Word ---------- */
        case 'word-text': {
          const e = await O.readOffice(files[0]);
          setOutput(O.docxText(e));
          break;
        }
        case 'word-html': {
          const e = await O.readOffice(files[0]);
          setOutput(O.docxToHtml(e));
          break;
        }
        case 'word-md': {
          const e = await O.readOffice(files[0]);
          setOutput(O.docxToMarkdown(e));
          break;
        }
        case 'word-info': {
          const e = await O.readOffice(files[0]);
          setOutput(O.docxInfo(e));
          break;
        }
        case 'word-images': {
          const e = await O.readOffice(files[0]);
          const imgs = O.docxImages(e);
          if (!imgs.length) {
            setOutput('文档内没有找到图片');
            break;
          }
          imgs.forEach((img, i) => {
            const ext = img.name.split('.').pop() || 'png';
            download(img.data as unknown as BlobPart, `图片${i + 1}.${ext}`);
          });
          setOutput(`已导出 ${imgs.length} 张图片：\n${imgs.map((x) => x.name).join('\n')}`);
          break;
        }
        case 'word-tables': {
          const e = await O.readOffice(files[0]);
          const tables = O.docxTables(e);
          if (!tables.length) {
            setOutput('文档内没有找到表格');
            break;
          }
          setOutput(
            tables
              .map((t, i) => `—— 表 ${i + 1} ——\n` + t.map((r) => r.join('\t')).join('\n'))
              .join('\n\n')
          );
          break;
        }
        case 'word-links': {
          const e = await O.readOffice(files[0]);
          const links = O.docxLinks(e);
          setOutput(links.length ? links.map((l) => `${l.text || '(无文本)'}  →  ${l.href}`).join('\n') : '未找到链接');
          break;
        }
        case 'word-merge': {
          const list: Awaited<ReturnType<typeof O.readOffice>>[] = [];
          for (const f of files) list.push(await O.readOffice(f));
          const blob = O.docxMerge(list);
          download(blob, '合并文档.docx', ACC);
          setOutput(`已合并 ${files.length} 个 Word 文档并导出`);
          break;
        }
        case 'word-watermark': {
          if (!text.trim()) throw new Error('请输入水印文字');
          const e = await O.readOffice(files[0]);
          download(O.docxWatermark(e, text.trim()), '水印文档.docx', ACC);
          setOutput('已添加水印并导出');
          break;
        }
        case 'word-compress': {
          const e = await O.readOffice(files[0]);
          const blob = await O.officeCompress(e);
          download(blob, files[0].name.replace(/\.[^.]+$/, '') + '_压缩.docx', ACC);
          setOutput(`原大小 ${Math.round(files[0].size / 1024)} KB → 压缩后 ${Math.round(blob.size / 1024)} KB`);
          break;
        }
        case 'word-compare': {
          const a = await O.readOffice(files[0]);
          const b = await O.readOffice(files[1]);
          setOutput(textDiff(O.docxText(a), O.docxText(b)));
          break;
        }
        case 'word-preview': {
          const e = await O.readOffice(files[0]);
          setOutput(O.docxToHtml(e));
          break;
        }
        case 'word-image': {
          const e = await O.readOffice(files[0]);
          const lines = O.docxText(e).split('\n');
          const blob = await textToPng(lines, files[0].name.replace(/\.[^.]+$/, ''));
          download(blob, '文档图片.png', 'image/png');
          setOutput(`已导出图片（${lines.length} 行文本）`);
          break;
        }
        case 'wps2word': {
          const e = await O.readOffice(files[0]);
          const paras = O.docxText(e)
            .split('\n')
            .filter((l) => l.trim())
            .map((text) => ({ text }));
          download(O.buildDocx(paras), files[0].name.replace(/\.[^.]+$/, '') + '.docx', ACC);
          setOutput(`已转换 ${paras.length} 个段落并导出 docx`);
          break;
        }
        case 'fanjian': {
          setOutput(toSimplified(text) + '\n\n———— 繁体版本 ————\n\n' + toTraditional(text));
          break;
        }

        /* ---------- Excel ---------- */
        case 'excel-csv': {
          const e = await O.readOffice(files[0]);
          const csv = O.xlsxToCsv(e);
          setOutput(csv);
          break;
        }
        case 'excel-xlsx': {
          const e = await O.readOffice(files[0]);
          download(O.csvToXlsx(O.xlsxToCsv(e)), '工作簿.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          setOutput('已导出 xlsx 文件');
          break;
        }
        case 'excel-merge': {
          const list: Awaited<ReturnType<typeof O.readOffice>>[] = [];
          for (const f of files) list.push(await O.readOffice(f));
          const csv = O.xlsxMerge(list);
          download(O.csvToXlsx(csv), '合并工作簿.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          setOutput(`已合并 ${files.length} 个工作表，共 ${O.parseCsv(csv).length} 行`);
          break;
        }
        case 'excel-split': {
          const e = await O.readOffice(files[0]);
          const parts = O.csvSplit(O.xlsxToCsv(e), 0);
          parts.forEach((p) => download(O.csvToXlsx(p.csv), `${p.name}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));
          setOutput(`已按第一列拆分 ${parts.length} 个文件：\n${parts.map((p) => p.name).join('\n')}`);
          break;
        }
        case 'excel-dedupe': {
          const e = await O.readOffice(files[0]);
          const before = O.parseCsv(O.xlsxToCsv(e)).length;
          const after = O.parseCsv(O.csvDedupe(O.xlsxToCsv(e))).length;
          setOutput(O.csvDedupe(O.xlsxToCsv(e)));
          setMsg(`去重前 ${before} 行，去重后 ${after} 行`);
          break;
        }
        case 'excel-compare': {
          const a = await O.readOffice(files[0]);
          const b = await O.readOffice(files[1]);
          setOutput(O.csvCompare(O.xlsxToCsv(a), O.xlsxToCsv(b)));
          break;
        }
        case 'excel-images': {
          const e = await O.readOffice(files[0]);
          const imgs = e.filter((x) => x.name.startsWith('xl/media/'));
          if (!imgs.length) {
            setOutput('工作簿内没有找到图片');
            break;
          }
          imgs.forEach((img, i) => {
            const ext = img.name.split('.').pop() || 'png';
            download(img.data as unknown as BlobPart, `图片${i + 1}.${ext}`);
          });
          setOutput(`已导出 ${imgs.length} 张图片`);
          break;
        }
        case 'excel-image': {
          const e = await O.readOffice(files[0]);
          const rows = O.xlsxToRows(e);
          const blob = await tableToPng(rows, files[0].name.replace(/\.[^.]+$/, ''));
          download(blob, '表格图片.png', 'image/png');
          setOutput(`已导出图片（${rows.length} 行）`);
          break;
        }
        case 'excel-preview': {
          const e = await O.readOffice(files[0]);
          const rows = O.xlsxToRows(e);
          setOutput(rows.map((r) => r.join('\t')).join('\n'));
          break;
        }
        case 'excel-vcf': {
          const e = await O.readOffice(files[0]);
          setOutput(O.csvToVcf(O.xlsxToCsv(e)));
          break;
        }

        /* ---------- CSV ---------- */
        case 'csv-dedupe': {
          setOutput(O.csvDedupe(text));
          break;
        }
        case 'csv-xlsx': {
          download(O.csvToXlsx(text), '工作簿.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          setOutput('已导出 xlsx 文件');
          break;
        }
        case 'csv-vcf': {
          setOutput(O.csvToVcf(text));
          break;
        }
        case 'csv-html': {
          const rows = O.parseCsv(text);
          setOutput(
            `<table border="1">\n${rows
              .map((r, i) => `<tr>${r.map((c) => (i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`)
              .join('\n')}\n</table>`
          );
          break;
        }
        case 'html2excel': {
          const csv = O.htmlTableToCsv(text);
          download(O.csvToXlsx(csv), '表格.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          setOutput(`已从网页表格生成 Excel，共 ${O.parseCsv(csv).length} 行`);
          break;
        }

        /* ---------- PPT ---------- */
        case 'ppt-text': {
          const e = await O.readOffice(files[0]);
          setOutput(O.pptxSlides(e).map((s) => `【${s.name}】\n${s.text}`).join('\n\n'));
          break;
        }
        case 'ppt-html': {
          const e = await O.readOffice(files[0]);
          setOutput(O.pptxToHtml(e));
          break;
        }
        case 'ppt-preview': {
          const e = await O.readOffice(files[0]);
          setOutput(O.pptxToHtml(e));
          break;
        }
        case 'ppt-images': {
          const e = await O.readOffice(files[0]);
          const imgs = e.filter((x) => x.name.startsWith('ppt/media/'));
          if (!imgs.length) {
            setOutput('PPT 内没有找到图片');
            break;
          }
          imgs.forEach((img, i) => {
            const ext = img.name.split('.').pop() || 'png';
            download(img.data as unknown as BlobPart, `图片${i + 1}.${ext}`);
          });
          setOutput(`已导出 ${imgs.length} 张图片`);
          break;
        }
        case 'ppt-merge': {
          const slides: { title: string; lines: string[] }[] = [];
          for (const f of files) {
            const e = await O.readOffice(f);
            for (const s of O.pptxSlides(e)) {
              const ls = s.text.split('\n').filter((x) => x.trim());
              slides.push({ title: ls[0] || f.name, lines: ls.slice(1) });
            }
          }
          download(
            O.buildPptx(slides),
            '合并演示.pptx',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          );
          setOutput(`已合并 ${files.length} 个 PPT，共 ${slides.length} 页`);
          break;
        }
        case 'ppt-split': {
          const e = await O.readOffice(files[0]);
          const slides = O.pptxSlides(e).map((s) => {
            const ls = s.text.split('\n').filter((x) => x.trim());
            return { title: ls[0] || s.name, lines: ls.slice(1) };
          });
          slides.forEach((s, i) =>
            download(
              O.buildPptx([s]),
              `${String(i + 1).padStart(2, '0')}_${s.title.slice(0, 20)}.pptx`,
              'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            )
          );
          setOutput(`已拆分为 ${slides.length} 个 PPT 文件`);
          break;
        }
        case 'ppt-compress': {
          const e = await O.readOffice(files[0]);
          const blob = await O.officeCompress(e);
          download(
            blob,
            files[0].name.replace(/\.[^.]+$/, '') + '_压缩.pptx',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          );
          setOutput(`原大小 ${Math.round(files[0].size / 1024)} KB → 压缩后 ${Math.round(blob.size / 1024)} KB`);
          break;
        }
        case 'ppt-image': {
          const e = await O.readOffice(files[0]);
          const slides = O.pptxSlides(e);
          for (let i = 0; i < slides.length; i++) {
            const s = slides[i];
            const blob = await textToPng(s.text.split('\n'), s.name);
            download(blob, `${String(i + 1).padStart(2, '0')}_${s.name}.png`, 'image/png');
          }
          setOutput(`已导出 ${slides.length} 张幻灯片图片`);
          break;
        }
      }
    } catch (e) {
      setMsg('处理失败：' + (e as Error).message);
      setOutput('');
    } finally {
      setBusy(false);
    }
  };

  const Icon = config.ops[0]?.key.startsWith('ppt') ? Presentation : config.ops[0]?.key.startsWith('excel') || config.ops[0]?.key.startsWith('csv') || config.ops[0]?.key === 'html2excel' ? Table : FileText;
  const needFile = !config.text;
  const fileLabel = fileCount === 2 ? '选择两个文件（对比）' : fileCount === 'many' ? '选择多个文件' : '选择文件';
  const minFiles = fileCount === 'many' ? 1 : fileCount;

  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      {needFile && (
        <div>
          <label className="panel-label">
            <Upload size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {fileLabel}
          </label>
          <input
            type="file"
            multiple={multi}
            accept={config.accept || '.docx,.xlsx,.pptx,.doc,.xls,.ppt,.wps,.et,.dps'}
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          {files.length > 0 && (
            <ul className="hint" style={{ paddingLeft: 18 }}>
              {files.map((f) => (
                <li key={f.name + f.size}>
                  {f.name}（{Math.round(f.size / 1024)} KB）
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {config.text && (
        <>
          <label className="panel-label">{config.textLabel || '输入内容'}</label>
          <textarea
            className="field"
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{ minHeight: 180, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}
            placeholder={config.textPlaceholder || ''}
          />
        </>
      )}
      <div className="btn-row">
        {config.ops.map((op) => (
          <button
            key={op.key}
            className="btn btn-primary"
            onClick={() => run(op.key)}
            disabled={busy || (needFile && files.length < minFiles) || (config.text && op.key !== 'csv-dedupe' && op.key !== 'csv-xlsx' && op.key !== 'csv-vcf' && op.key !== 'csv-html' && op.key !== 'html2excel' && op.key !== 'fanjian' && !text.trim())}
          >
            <Icon size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {op.label}
          </button>
        ))}
      </div>
      {msg && <div className="status-line status-ok">{msg}</div>}
      {output && (
        <>
          <label className="panel-label">
            <Download size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            结果
          </label>
          <textarea
            className="field"
            value={output}
            readOnly
            style={{ minHeight: 200, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}
          />
          <div className="btn-row">
            <button className="btn" onClick={() => navigator.clipboard.writeText(output)}>
              复制结果
            </button>
            <button className="btn" onClick={() => download(output as unknown as BlobPart, 'result.txt', 'text/plain;charset=utf-8')}>
              下载结果
            </button>
          </div>
        </>
      )}
      <p className="hint">文件全程在浏览器本地解析，不会上传到任何服务器。</p>
    </div>
  );
}
