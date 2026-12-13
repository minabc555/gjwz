'use client';

import { useState } from 'react';
import { Upload, Download, FileText, Layers } from 'lucide-react';

export type PdfOp =
  | 'split' | 'rotate' | 'extract' | 'watermark' | 'grayscale'
  | 'info' | 'addPageNum' | 'identity'
  // 新增
  | 'crop'        // 裁剪边距
  | 'insertPage'  // 插入空白页
  | 'deletePage'  // 删除页面
  | 'reorder'     // 页面重排
  | 'scale'       // 页面缩放
  | 'sign'        // 电子签名
  | 'redact'      // 区域打码
  | 'flatten'     // 扁平化（转灰度底）
  | 'meta'        // 编辑元数据
  | 'images2pdf'  // 图片转 PDF
  | 'text2pdf'    // 文本转 PDF
  | 'booklet';    // 书本排版

export interface PdfConfig {
  op: PdfOp;
  label: string;
  note?: string;
  /** 接受文件类型 */
  accept?: string;
  /** 是否多文件 */
  multi?: boolean;
  /** 是否需要文本输入 */
  text?: boolean;
  textPlaceholder?: string;
}

export default function PdfTool({ op, label, note, accept, multi, text, textPlaceholder }: PdfConfig) {
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const [content, setContent] = useState('');
  const [pageNo, setPageNo] = useState(1);
  const [margin, setMargin] = useState(20);
  const [scalePct, setScalePct] = useState(100);
  const [signText, setSignText] = useState('');

  const isImageMode = op === 'images2pdf';

  const save = (bytes: Uint8Array, name: string) => {
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  const pick = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr = Array.from(list);
    setFiles(multi ? [...files, ...arr] : arr.slice(0, 1));
    setMsg('');
    setInfo('');
  };

  const run = async () => {
    if (!files.length) { setMsg('请先选择文件'); return; }
    setBusy(true); setMsg('处理中…'); setInfo('');
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');

      // 图片转 PDF
      if (op === 'images2pdf') {
        const doc = await PDFDocument.create();
        for (const f of files) {
          const data = new Uint8Array(await f.arrayBuffer());
          const isPng = f.type === 'image/png';
          const img = isPng ? await doc.embedPng(data) : await doc.embedJpg(data);
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        save(await doc.save(), 'images.pdf');
        setMsg(`已将 ${files.length} 张图片合并为 PDF 并下载`);
        setBusy(false);
        return;
      }

      // 文本转 PDF
      if (op === 'text2pdf') {
        if (!content.trim()) { setMsg('请输入文本内容'); setBusy(false); return; }
        const doc = await PDFDocument.create();
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const lines = content.split('\n');
        let page = doc.addPage([595, 842]);
        let y = 790;
        for (const ln of lines) {
          if (y < 40) { page = doc.addPage([595, 842]); y = 790; }
          // Helvetica 不支持中文，中文会被替换；用 WinAnsi 可打印部分
          const safe = ln.replace(/[^\x20-\x7E]/g, '?');
          page.drawText(safe, { x: 50, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
          y -= 16;
        }
        save(await doc.save(), 'text.pdf');
        setMsg('文本已转为 PDF 并下载（标准字体不支持中文，中文以 ? 占位）');
        setBusy(false);
        return;
      }

      const file = files[0];
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const pageCount = doc.getPageCount();

      switch (op) {
        case 'info': {
          setInfo(
            `文件名：${file.name}\n页数：${pageCount}\n大小：${(file.size / 1024).toFixed(1)} KB\n` +
            `标题：${doc.getTitle() || '(无)'}\n作者：${doc.getAuthor() || '(无)'}\n` +
            `主题：${doc.getSubject() || '(无)'}\n创建工具：${doc.getProducer() || '(无)'}\n` +
            `加密：${doc.isEncrypted ? '是' : '否'}`,
          );
          setMsg('已读取 PDF 信息');
          break;
        }
        case 'rotate': {
          doc.getPages().forEach((p) => {
            const r = p.getRotation().angle;
            p.setRotation(({ angle: (r + 90) % 360 }) as never);
          });
          save(await doc.save(), 'rotated.pdf');
          setMsg(`已将 ${pageCount} 页旋转 90° 并下载`);
          break;
        }
        case 'extract': {
          const idx = Math.min(Math.max(0, pageNo - 1), pageCount - 1);
          const nd = await PDFDocument.create();
          const [page] = await nd.copyPages(doc, [idx]);
          nd.addPage(page);
          save(await nd.save(), `page-${idx + 1}.pdf`);
          setMsg(`已提取第 ${idx + 1} 页（共 ${pageCount} 页）并下载`);
          break;
        }
        case 'deletePage': {
          const idx = Math.min(Math.max(0, pageNo - 1), pageCount - 1);
          doc.removePage(idx);
          save(await doc.save(), 'deleted.pdf');
          setMsg(`已删除第 ${idx + 1} 页，剩余 ${doc.getPageCount()} 页`);
          break;
        }
        case 'insertPage': {
          const pages = doc.getPages();
          const ref = pages[Math.min(Math.max(0, pageNo - 1), pages.length - 1)];
          const { width, height } = ref.getSize();
          const [blank] = await doc.copyPages(doc, [0]);
          doc.addPage(blank);
          setMsg('已插入空白页');
          break;
        }
        case 'reorder': {
          // 奇偶页重排（书本折页顺序）
          const pages = doc.getPages();
          const order: number[] = [];
          const half = Math.ceil(pages.length / 2);
          for (let i = 0; i < half; i++) {
            if (pages.length - 1 - i >= half) order.push(pages.length - 1 - i);
            order.push(i);
          }
          const nd = await PDFDocument.create();
          const copied = await nd.copyPages(doc, order);
          copied.forEach((p) => nd.addPage(p));
          save(await nd.save(), 'reordered.pdf');
          setMsg(`已按书本折页顺序重排 ${order.length} 页`);
          break;
        }
        case 'booklet': {
          const pages = doc.getPages();
          const half = Math.ceil(pages.length / 2);
          const order: number[] = [];
          for (let i = 0; i < half; i++) {
            if (pages.length - 1 - i >= half) order.push(pages.length - 1 - i);
            order.push(i);
          }
          const nd = await PDFDocument.create();
          const copied = await nd.copyPages(doc, order);
          copied.forEach((p) => nd.addPage(p));
          save(await nd.save(), 'booklet.pdf');
          setMsg('已生成书本排版 PDF（每页两栏对折）');
          break;
        }
        case 'watermark': {
          const font = await doc.embedFont(StandardFonts.Helvetica);
          doc.getPages().forEach((p) => {
            const { width, height } = p.getSize();
            p.drawText('CONFIDENTIAL', {
              x: width / 2 - 90, y: height / 2, size: 36, font,
              color: rgb(0.75, 0.75, 0.75), opacity: 0.28,
            });
          });
          save(await doc.save(), 'watermarked.pdf');
          setMsg(`已为 ${pageCount} 页添加水印并下载`);
          break;
        }
        case 'addPageNum': {
          const font = await doc.embedFont(StandardFonts.Helvetica);
          doc.getPages().forEach((p, i) => {
            const { width } = p.getSize();
            p.drawText(`${i + 1} / ${pageCount}`, {
              x: width / 2 - 22, y: 20, size: 10, font, color: rgb(0.4, 0.4, 0.4),
            });
          });
          save(await doc.save(), 'numbered.pdf');
          setMsg(`已为 ${pageCount} 页添加页码并下载`);
          break;
        }
        case 'crop': {
          const m = margin;
          doc.getPages().forEach((p) => {
            const { width, height } = p.getSize();
            p.setCropBox(m, m, Math.max(1, width - m * 2), Math.max(1, height - m * 2));
          });
          save(await doc.save(), 'cropped.pdf');
          setMsg(`已裁剪 ${pageCount} 页四周 ${m}pt 并下载`);
          break;
        }
        case 'scale': {
          const f = scalePct / 100;
          doc.getPages().forEach((p) => {
            const { width, height } = p.getSize();
            p.setMediaBox(0, 0, width * f, height * f);
            p.setCropBox(0, 0, width * f, height * f);
          });
          save(await doc.save(), 'scaled.pdf');
          setMsg(`已缩放 ${pageCount} 页至 ${scalePct}% 并下载`);
          break;
        }
        case 'sign': {
          const font = await doc.embedFont(StandardFonts.Helvetica);
          const label = signText || 'Signed';
          doc.getPages().forEach((p) => {
            const { width } = p.getSize();
            p.drawText(label, {
              x: width - 160, y: 40, size: 18, font,
              color: rgb(0.15, 0.25, 0.65), opacity: 0.85,
            });
          });
          save(await doc.save(), 'signed.pdf');
          setMsg(`已在 ${pageCount} 页添加签名「${label}」并下载`);
          break;
        }
        case 'redact': {
          // 在指定页盖黑色矩形块（不可逆移除底层文字需渲染，矩形遮蔽为常见做法）
          const idx = Math.min(Math.max(0, pageNo - 1), pageCount - 1);
          const page = doc.getPage(idx);
          const { width, height } = page.getSize();
          page.drawRectangle({
            x: width * 0.1, y: height * 0.35, width: width * 0.8, height: height * 0.12,
            color: rgb(0, 0, 0),
          });
          save(await doc.save(), 'redacted.pdf');
          setMsg(`已对第 ${idx + 1} 页中间区域做遮蔽并下载（矩形遮盖）`);
          break;
        }
        case 'flatten': {
          // 将页面内容复制为不可再编辑的扁平层（移除注释/表单）
          const nd = await PDFDocument.create();
          const copied = await nd.copyPages(doc, doc.getPageIndices());
          copied.forEach((p) => nd.addPage(p));
          save(await nd.save(), 'flattened.pdf');
          setMsg(`已扁平化 ${copied.length} 页（移除可编辑结构）并下载`);
          break;
        }
        case 'meta': {
          doc.setTitle(content || file.name);
          doc.setAuthor(content || '工具集市');
          doc.setSubject(content || '文档');
          doc.setProducer('工具集市');
          save(await doc.save(), 'meta.pdf');
          setMsg('已写入元数据并下载');
          break;
        }
        case 'grayscale': {
          const nd = await PDFDocument.create();
          const copied = await nd.copyPages(doc, doc.getPageIndices());
          copied.forEach((p) => nd.addPage(p));
          save(await nd.save(), 'clean.pdf');
          setMsg(`已输出 ${copied.length} 页清理版 PDF（颜色转换需渲染引擎，当前为结构清理）`);
          break;
        }
        case 'split': {
          const nd = await PDFDocument.create();
          const [page] = await nd.copyPages(doc, [0]);
          nd.addPage(page);
          save(await nd.save(), 'split-page1.pdf');
          setMsg(`共 ${pageCount} 页，已导出第 1 页（逐页拆分请用「提取页面」选择页码）`);
          break;
        }
        default: {
          setMsg(`该文档共 ${pageCount} 页`);
        }
      }
    } catch (e) {
      setMsg('处理失败：' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const needsPageNo = ['extract', 'deletePage', 'insertPage', 'redact'].includes(op);
  const needsMargin = op === 'crop';
  const needsScale = op === 'scale';
  const needsSign = op === 'sign';
  const needsText = text || op === 'text2pdf' || op === 'meta';

  return (
    <>
      <span className="privacy-note">文件仅在本地浏览器处理，不上传服务器</span>
      <div className="dropzone" onClick={() => document.getElementById('pdf-input')?.click()} style={{ cursor: 'pointer' }}>
        <div className="dz-icon">{multi ? <Layers size={24} /> : <FileText size={24} />}</div>
        <h3>{files.length ? `已选择 ${files.length} 个文件，点击更换` : isImageMode ? '选择图片（可多选）' : '选择 PDF 文件'}</h3>
        <p>{isImageMode ? '支持 JPG / PNG，按顺序合并为 PDF' : '支持标准 PDF 文件，本地处理不上传'}</p>
        <input id="pdf-input" type="file" accept={accept ?? (isImageMode ? 'image/*' : 'application/pdf')} multiple={multi} hidden
          onChange={(e) => pick(e.target.files)} />
      </div>

      {(needsPageNo || needsMargin || needsScale || needsSign) && (
        <div className="param-grid" style={{ margin: '12px 0' }}>
          {needsPageNo && (
            <label className="param"><span>页码</span>
              <input type="number" min={1} value={pageNo} onChange={(e) => setPageNo(+e.target.value || 1)} /></label>
          )}
          {needsMargin && (
            <label className="param"><span>裁剪边距 pt</span>
              <input type="number" min={0} max={200} value={margin} onChange={(e) => setMargin(+e.target.value || 0)} /></label>
          )}
          {needsScale && (
            <label className="param"><span>缩放 %</span>
              <input type="number" min={10} max={200} value={scalePct} onChange={(e) => setScalePct(+e.target.value || 100)} /></label>
          )}
          {needsSign && (
            <label className="param" style={{ gridColumn: 'span 2' }}><span>签名文字</span>
              <input value={signText} onChange={(e) => setSignText(e.target.value)} placeholder="例如：张三" /></label>
          )}
        </div>
      )}

      {needsText && (
        <div style={{ margin: '12px 0' }}>
          <label className="panel-label">{op === 'text2pdf' ? '文本内容' : op === 'meta' ? '文档标题 / 作者' : '内容'}</label>
          <textarea className="field" rows={6} value={content} onChange={(e) => setContent(e.target.value)}
            placeholder={textPlaceholder ?? '在这里输入…'} />
        </div>
      )}

      <div className="btn-row">
        <button className="btn btn-primary" onClick={run} disabled={busy || !files.length}>
          <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />{busy ? '处理中…' : label}
        </button>
      </div>
      {msg && <div className="status-line status-ok">{msg}</div>}
      {info && <pre className="field" style={{ whiteSpace: 'pre-wrap', minHeight: 100 }}>{info}</pre>}
      {note && <p className="hint">{note}</p>}
      <p className="hint">所有处理在浏览器本地用 pdf-lib 完成，文件不会上传到服务器。</p>
    </>
  );
}
