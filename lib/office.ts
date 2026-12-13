import { readZip, writeZip, writeZipCompressed, textOf, type ZipEntry } from './zip';

/* ============ Word (docx) ============ */

/** 提取 docx 正文纯文本 */
export function docxText(entries: ZipEntry[]): string {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml，可能不是 Word 文档');
  const xml = textOf(doc);
  const paras = xml.split(/<\/w:p>/).map((p) => {
    const texts = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]);
    return texts.join('')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  });
  return paras.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** docx → HTML（按段落与标题） */
export function docxToHtml(entries: ZipEntry[]): string {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml');
  const xml = textOf(doc);
  const out: string[] = [];
  for (const p of xml.split(/<\/w:p>/)) {
    const texts = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]);
    const t = texts.join('')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    if (!t.trim()) continue;
    const style = (p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
    const heading = style.match(/^Heading(\d)$/);
    if (heading) out.push(`<h${heading[1]}>${t}</h${heading[1]}>`);
    else if (style === 'Title') out.push(`<h1>${t}</h1>`);
    else out.push(`<p>${t}</p>`);
  }
  return out.join('\n');
}

export function docxToMarkdown(entries: ZipEntry[]): string {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml');
  const xml = textOf(doc);
  const out: string[] = [];
  for (const p of xml.split(/<\/w:p>/)) {
    const texts = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]);
    const t = texts.join('').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    if (!t.trim()) continue;
    const style = (p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
    const heading = style.match(/^Heading(\d)$/);
    if (heading) out.push(`${'#'.repeat(Number(heading[1]))} ${t}`);
    else out.push(t);
  }
  return out.join('\n\n');
}

/** 提取 docx 内嵌图片 */
export function docxImages(entries: ZipEntry[]): ZipEntry[] {
  return entries.filter((e) => e.name.startsWith('word/media/'));
}

/** docx 文档信息 */
export function docxInfo(entries: ZipEntry[]): string {
  const core = entries.find((e) => e.name === 'docProps/core.xml');
  const app = entries.find((e) => e.name === 'docProps/app.xml');
  const pick = (xml: string | undefined, tag: string) => {
    if (!xml) return '';
    const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
    return m ? m[1] : '';
  };
  const cx = core ? textOf(core) : '';
  const ax = app ? textOf(app) : '';
  const rows: string[] = [];
  rows.push(`段落数：${(textOf(entries.find((e) => e.name === 'word/document.xml')!) || '').split('</w:p>').length - 1}`);
  rows.push(`内嵌图片：${docxImages(entries).length} 张`);
  rows.push(`字数：${docxText(entries).replace(/\s/g, '').length}`);
  if (pick(cx, 'dc:creator')) rows.push(`作者：${pick(cx, 'dc:creator')}`);
  if (pick(cx, 'dcterms:created')) rows.push(`创建时间：${pick(cx, 'dcterms:created')}`);
  if (pick(ax, 'Application')) rows.push(`生成程序：${pick(ax, 'Application')}`);
  return rows.join('\n');
}

/* ============ Excel (xlsx) ============ */

interface XCell {
  value: string;
  /** n=数值 s=共享字符串 inlineStr=内联字符串 */
  type: string;
}

function parseXmlRows(xml: string): XCell[][] {
  const rows: XCell[][] = [];
  const rowMatches = xml.match(/<row[^>]*>[\s\S]*?<\/row>/g) || [];
  for (const rowXml of rowMatches) {
    const cells: XCell[] = [];
    const cellMatches = rowXml.match(/<c\b[^>]*\/>|<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
    for (const cellXml of cellMatches) {
      const ref = (cellXml.match(/<c\b[^>]*r="([A-Z]+)\d+"/) || [])[1] || '';
      const type = (cellXml.match(/<c\b[^>]*t="([^"]+)"/) || [])[1] || 'n';
      const v = (cellXml.match(/<v[^>]*>([\s\S]*?)<\/v>/) || [])[1] ?? '';
      const inline = (cellXml.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/) || [])[1] ?? '';
      const value = type === 's' ? v : type === 'inlineStr' ? inline : v;
      if (!ref) {
        cells.push({ value, type });
        continue;
      }
      const col = ref.split('').reduce((a, c) => a * 26 + (c.charCodeAt(0) - 64), 0) - 1;
      while (cells.length < col) cells.push({ value: '', type: 'n' });
      cells[col] = { value, type };
    }
    rows.push(cells);
  }
  return rows;
}

/** xlsx → CSV（读第一张工作表） */
export function xlsxToCsv(entries: ZipEntry[]): string {
  const sharedEntry = entries.find((e) => e.name === 'xl/sharedStrings.xml');
  const shared: string[] = [];
  if (sharedEntry) {
    const sx = textOf(sharedEntry);
    for (const si of sx.match(/<si>[\s\S]*?<\/si>/g) || []) {
      const texts = [...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]);
      shared.push(texts.join(''));
    }
  }
  const sheet = entries.find((e) => /^xl\/worksheets\/sheet1\.xml$/.test(e.name));
  if (!sheet) throw new Error('未找到工作表数据');
  const rows = parseXmlRows(textOf(sheet));
  return rows
    .map((r) =>
      r
        .map((cell) => {
          if (cell.type === 's') {
            const s = shared[Number(cell.value)];
            const v = s === undefined ? cell.value : s;
            return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
          }
          const v = cell.value;
          if (v === '') return '';
          return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(',')
    )
    .join('\n');
}

/** CSV → xlsx（生成最小可用工作簿） */
export function csvToXlsx(csv: string, sheetName = 'Sheet1'): Blob {
  const rows = csv.split(/\r?\n/).filter((r, i, arr) => r !== '' || i < arr.length - 1);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sheetRows = rows.map((row, r) => {
    const cells = row.split(',').map((v, c) => {
      const clean = v.replace(/^"|"$/g, '').replace(/""/g, '"');
      const colName = colLetter(c);
      const isNum = /^-?\d+(\.\d+)?$/.test(clean);
      if (isNum) return `<c r="${colName}${r + 1}"><v>${clean}</v></c>`;
      return `<c r="${colName}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(clean)}</t></is></c>`;
    }).join('');
    return `<row r="${r + 1}">${cells}</row>`;
  }).join('');

  const files: ZipEntry[] = [
    { name: '[Content_Types].xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`) },
    { name: '_rels/.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { name: 'xl/workbook.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`) },
    { name: 'xl/worksheets/sheet1.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`) },
  ];
  return writeZip(files);
}

function colLetter(n: number): string {
  let s = '';
  n += 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function enc(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

/* ============ PPT (pptx) ============ */

export function pptxSlides(entries: ZipEntry[]): { name: string; text: string }[] {
  const slides = entries
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
    .sort((a, b) => {
      const na = Number(a.name.match(/slide(\d+)/)![1]);
      const nb = Number(b.name.match(/slide(\d+)/)![1]);
      return na - nb;
    });
  return slides.map((s, i) => {
    const xml = textOf(s);
    const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => m[1]);
    return { name: `第 ${i + 1} 页`, text: texts.join('\n') };
  });
}

export function pptxToHtml(entries: ZipEntry[]): string {
  const slides = pptxSlides(entries);
  return slides.map((s) => `<section class="slide">\n${s.text.split('\n').map((t) => `<h2>${t}</h2>`).join('\n')}\n</section>`).join('\n\n');
}

/* ============ CSV 工具 ============ */

export function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let cur = '';
  let row: string[] = [];
  let inQuote = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuote) {
      if (ch === '"') {
        if (csv[i + 1] === '"') { cur += '"'; i++; } else inQuote = false;
      } else cur += ch;
    } else if (ch === '"') inQuote = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

export function csvDedupe(csv: string): string {
  const rows = parseCsv(csv);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    const key = r.join('\u0001');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r.join(','));
  }
  return out.join('\n');
}

export function csvMerge(files: { name: string; csv: string }[]): string {
  const all: string[][] = [];
  for (const f of files) {
    const rows = parseCsv(f.csv);
    if (!rows.length) continue;
    const header = rows[0];
    const body = rows.slice(1);
    if (!all.length) all.push(header);
    for (const r of body) {
      if (r.length < header.length) {
        const fill = header.map((_, i) => (i === 0 ? f.name : r[i] ?? ''));
        all.push(fill);
      } else all.push(r);
    }
  }
  return all.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
}

export function csvSplit(csv: string, keyCol: number): { name: string; csv: string }[] {
  const rows = parseCsv(csv);
  if (!rows.length) return [];
  const header = rows[0];
  const groups = new Map<string, string[][]>();
  for (const r of rows.slice(1)) {
    const key = r[keyCol] || '未分类';
    if (!groups.has(key)) groups.set(key, [header]);
    groups.get(key)!.push(r);
  }
  return [...groups.entries()].map(([k, rs]) => ({
    name: k,
    csv: rs.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n'),
  }));
}

export function htmlTableToCsv(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const table = doc.querySelector('table');
  if (!table) throw new Error('未找到 <table> 表格');
  const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th,td')).map((td) => (td.textContent || '').replace(/\s+/g, ' ').trim())
  );
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
}

export function csvToVcf(csv: string): string {
  const rows = parseCsv(csv);
  if (!rows.length) return '';
  const header = rows[0];
  const idx = (n: string) => header.findIndex((h) => h.includes(n));
  const nameIdx = idx('姓名') >= 0 ? idx('姓名') : 0;
  const phoneIdx = idx('电话') >= 0 ? idx('电话') : idx('手机') >= 0 ? idx('手机') : 1;
  const out: string[] = [];
  for (const r of rows.slice(1)) {
    out.push('BEGIN:VCARD');
    out.push('VERSION:3.0');
    out.push(`FN:${r[nameIdx] ?? ''}`);
    out.push(`TEL;TYPE=CELL:${r[phoneIdx] ?? ''}`);
    out.push('END:VCARD');
    out.push('');
  }
  return out.join('\n');
}

export function csvCompare(a: string, b: string): string {
  const ra = parseCsv(a), rb = parseCsv(b);
  const max = Math.max(ra.length, rb.length);
  const out: string[] = [];
  let diff = 0;
  for (let i = 0; i < max; i++) {
    const x = (ra[i] || []).join(' | ');
    const y = (rb[i] || []).join(' | ');
    if (x === y) out.push(`  ${x}`);
    else { diff++; out.push(`- ${x}`); out.push(`+ ${y}`); }
  }
  out.push('', `差异行数：${diff}`);
  return out.join('\n');
}

/* 入口：读取 Office 文件 */
export async function readOffice(file: File): Promise<ZipEntry[]> {
  return readZip(file);
}

/* ============ 表格提取 / 链接提取 ============ */

/** 提取 docx 中的表格（返回二维数组） */
export function docxTables(entries: ZipEntry[]): string[][][] {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml');
  const xml = textOf(doc);
  const tables: string[][][] = [];
  for (const tblXml of xml.split(/<w:tbl>/).slice(1)) {
    const body = tblXml.split('</w:tbl>')[0];
    const rows: string[][] = [];
    for (const rowXml of body.split(/<w:tr[\s>]/).slice(1)) {
      const cells: string[] = [];
      for (const cellXml of rowXml.split(/<w:tc>/).slice(1)) {
        const cell = cellXml.split('</w:tc>')[0];
        const texts = [...cell.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]);
        cells.push(
          texts
            .join('')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
        );
      }
      rows.push(cells);
    }
    tables.push(rows);
  }
  return tables;
}

/** 提取 docx 中的超链接（文本 + 地址） */
export function docxLinks(entries: ZipEntry[]): { text: string; href: string }[] {
  const relsEntry = entries.find((e) => e.name === 'word/_rels/document.xml.rels');
  const relMap = new Map<string, string>();
  if (relsEntry) {
    const rx = textOf(relsEntry);
    for (const m of rx.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g)) {
      relMap.set(m[1], m[2]);
    }
  }
  const doc = entries.find((e) => e.name === 'word/document.xml');
  const out: { text: string; href: string }[] = [];
  if (doc) {
    const xml = textOf(doc);
    for (const m of xml.matchAll(/<w:hyperlink([^>]*)>([\s\S]*?)<\/w:hyperlink>/g)) {
      const attrs = m[1];
      const rid = (attrs.match(/r:id="([^"]+)"/) || [])[1] || '';
      const texts = [...m[2].matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((x) => x[1]);
      const href = relMap.get(rid) || '';
      if (href) out.push({ text: texts.join(''), href });
    }
  }
  // 纯文本 URL
  const text = doc ? textOf(doc) : '';
  const plain = [...text.matchAll(/(https?:\/\/[^\s<>"']+)/g)].map((m) => m[1]);
  for (const u of plain) {
    if (!out.some((o) => o.href === u)) out.push({ text: u, href: u });
  }
  return out;
}

/* ============ docx 合并 / 水印 / 重打包 ============ */

interface DocxPart {
  body: string;
  rels: string;
}

function readDocxParts(entries: ZipEntry[]): DocxPart {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml，可能不是 Word 文档');
  const xml = textOf(doc);
  const bodyMatch = xml.match(/<w:body[^>]*>([\s\S]*)<\/w:body>/);
  let body = bodyMatch ? bodyMatch[1] : xml;
  // 去掉末尾的 sectPr（每个文档只保留一个）
  body = body.replace(/<w:sectPr[\s\S]*?<\/w:sectPr>/g, '');
  const relsEntry = entries.find((e) => e.name === 'word/_rels/document.xml.rels');
  const rels = relsEntry ? textOf(relsEntry) : '';
  return { body, rels };
}

function nextRelId(rels: string): string {
  let max = 0;
  for (const m of rels.matchAll(/Id="rId(\d+)"/g)) max = Math.max(max, Number(m[1]));
  return `rId${max + 1}`;
}

/**
 * 合并多个 docx：以第一个为基底，追加其余文档的正文段落，
 * 图片资源一并复制并重映射 rId，保证打开不丢图。
 */
export function docxMerge(sources: ZipEntry[][]): Blob {
  if (!sources.length) throw new Error('请至少选择一个 Word 文件');
  const base = sources[0].map((e) => ({ ...e }));
  const baseDocIdx = base.findIndex((e) => e.name === 'word/document.xml');
  const baseParts = readDocxParts(base);
  let rels = baseParts.rels;
  let body = baseParts.body;

  for (let si = 1; si < sources.length; si++) {
    const src = sources[si];
    const parts = readDocxParts(src);
    // 源文档 rId -> 目标
    const srcRelMap = new Map<string, string>();
    for (const m of parts.rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g)) {
      srcRelMap.set(m[1], m[2]);
    }
    let addBody = parts.body;
    // 图片重映射
    for (const m of parts.body.matchAll(/r:(embed|id|link)="([^"]+)"/g)) {
      const attr = m[1];
      const rid = m[2];
      const target = srcRelMap.get(rid);
      if (!target) continue;
      const fileName = target.replace(/^\.\.\//, '').replace(/^\//, '');
      const srcEntry = src.find((e) => e.name === fileName);
      if (!srcEntry) continue;
      const ext = fileName.split('.').pop() || 'bin';
      const newName = `word/media/merged_${si}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const newId = nextRelId(rels);
      rels = rels.replace(
        '</Relationships>',
        `<Relationship Id="${newId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${newName.replace('word/', '')}"/></Relationships>`
      );
      base.push({ name: newName, data: srcEntry.data });
      addBody = addBody.split(`r:${attr}="${rid}"`).join(`r:${attr}="${newId}"`);
    }
    body += addBody;
  }

  const baseDoc = base[baseDocIdx];
  const sectMatch = textOf(baseDoc).match(/<w:sectPr[\s\S]*?<\/w:sectPr>/);
  const finalDoc =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" ' +
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w10="urn:schemas-microsoft-com:office:word">' +
    `<w:body>${body}${sectMatch ? sectMatch[0] : ''}</w:body></w:document>`;

  base[baseDocIdx] = { name: 'word/document.xml', data: enc(finalDoc) };
  const relIdx = base.findIndex((e) => e.name === 'word/_rels/document.xml.rels');
  if (relIdx >= 0) base[relIdx] = { name: 'word/_rels/document.xml.rels', data: enc(rels) };
  else base.push({ name: 'word/_rels/document.xml.rels', data: enc(rels) });
  return writeZip(base);
}

const WATERMARK_SHAPETYPE =
  '<v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e">' +
  '<v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/>' +
  '<v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/>' +
  '<v:f eqn="if @0 @4 21600"/><v:f eqn="mid @5 @6"/><v:f eqn="mid @8 @5"/><v:f eqn="mid @7 @8"/><v:f eqn="mid @6 @7"/>' +
  '<v:f eqn="sum @6 0 @5"/></v:formulas>' +
  '<v:path textpathok="t" o:connecttype="custom" o:connectlocs="@9,0;@10,10800;@11,21600;@12,10800" o:connectangles="270,180,90,0"/>' +
  '<v:textpath on="t" fitshape="t"/><v:handles><v:h position="#0,bottomRight" xrange="6629,14971"/></v:handles></v:shapetype>';

function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 给 docx 添加文字水印（WordArt 形状，斜向平铺于每页） */
export function docxWatermark(entries: ZipEntry[], watermarkText: string): Blob {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) throw new Error('未找到 word/document.xml');
  const xml = textOf(doc);
  const shape =
    '<w:p><w:r><w:pict xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" ' +
    'xmlns:w10="urn:schemas-microsoft-com:office:word">' +
    WATERMARK_SHAPETYPE +
    '<v:shape id="PowerPlusWaterMarkObject" o:spid="_x0000_s2049" type="#_x0000_t136" ' +
    'style="position:absolute;margin-left:0;margin-top:0;width:468pt;height:117pt;rotation:315;z-index:-251654144;' +
    'mso-position-horizontal:center;mso-position-horizontal-relative:margin;mso-position-vertical:center;' +
    'mso-position-vertical-relative:margin" o:allowincell="f" fillcolor="#d0d0d0" stroked="f">' +
    '<v:fill opacity=".5"/>' +
    `<v:textpath style="font-family:&quot;微软雅黑&quot;;font-size:1pt" string="${escXml(watermarkText)}"/>` +
    '</v:shape></w:pict></w:r></w:p>';
  const next = xml.replace(/<w:body[^>]*>/, (m) => m + shape);
  return writeZip(entries.map((e) => (e.name === 'word/document.xml' ? { name: e.name, data: enc(next) } : e)));
}

/** 重新压缩 docx（重新打包并 deflate） */
export async function docxCompress(entries: ZipEntry[]): Promise<Blob> {
  return writeZipCompressed(entries);
}

/** 重新压缩任意 Office 包 */
export async function officeCompress(entries: ZipEntry[]): Promise<Blob> {
  return writeZipCompressed(entries);
}

/* ============ 生成 docx / xlsx / pptx ============ */

/** 由段落数组生成 docx */
export function buildDocx(paragraphs: { text: string; heading?: boolean }[]): Blob {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = paragraphs
    .map((p) =>
      p.heading
        ? `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${esc(p.text)}</w:t></w:r></w:p>`
        : `<w:p><w:r><w:t xml:space="preserve">${esc(p.text)}</w:t></w:r></w:p>`
    )
    .join('');
  const files: ZipEntry[] = [
    {
      name: '[Content_Types].xml',
      data: enc(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          '</Types>'
      ),
    },
    {
      name: '_rels/.rels',
      data: enc(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          '</Relationships>'
      ),
    },
    {
      name: 'word/document.xml',
      data: enc(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
          'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          `<w:body>${body}</w:body></w:document>`
      ),
    },
  ];
  return writeZip(files);
}

const PPT_THEME =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Simple">' +
  '<a:themeElements><a:clrScheme name="Simple"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>' +
  '<a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="44546A"/></a:dk2>' +
  '<a:lt2><a:srgbClr val="E7E6E6"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1>' +
  '<a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3>' +
  '<a:accent4><a:srgbClr val="FFC000"/></a:accent4><a:accent5><a:srgbClr val="5B9BD5"/></a:accent5>' +
  '<a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink>' +
  '<a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme>' +
  '<a:fontScheme name="Simple"><a:majorFont><a:latin typeface="Calibri Light"/><a:ea typeface="微软雅黑"/></a:majorFont>' +
  '<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface="微软雅黑"/></a:minorFont></a:fontScheme>' +
  '<a:fmtScheme name="Simple"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
  '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
  '<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
  '<a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' +
  '<a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
  '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle>' +
  '<a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
  '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' +
  '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';

/** 由幻灯片数组生成 pptx（每页：标题 + 正文行） */
export function buildPptx(slides: { title: string; lines: string[] }[]): Blob {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const files: ZipEntry[] = [];
  const slideOverrides: string[] = [];
  const presRels: string[] = [];

  slides.forEach((s, i) => {
    const n = i + 1;
    slideOverrides.push(
      `<Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    );
    presRels.push(
      `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"/>`
    );
    const paras = [
      `<a:p><a:r><a:rPr lang="zh-CN" sz="3200" b="1"/><a:t>${esc(s.title)}</a:t></a:r></a:p>`,
      ...s.lines.map(
        (l) => `<a:p><a:r><a:rPr lang="zh-CN" sz="2000"/><a:t>${esc(l)}</a:t></a:r></a:p>`
      ),
    ].join('');
    files.push({
      name: `ppt/slides/slide${n}.xml`,
      data: enc(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
          'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
          'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
          '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
          '<p:grpSpPr/>' +
          '<p:sp><p:nvSpPr><p:cNvPr id="2" name="标题"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>' +
          '<p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>' +
          '<p:spPr><a:xfrm><a:off x="685800" y="457200"/><a:ext cx="7772400" cy="1143000"/></a:xfrm></p:spPr>' +
          '<p:txBody><a:bodyPr/><a:lstStyle/>' +
          `<a:p><a:r><a:rPr lang="zh-CN" sz="3200" b="1"/><a:t>${esc(s.title)}</a:t></a:r></a:p>` +
          '</p:txBody></p:sp>' +
          '<p:sp><p:nvSpPr><p:cNvPr id="3" name="内容"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>' +
          '<p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>' +
          '<p:spPr><a:xfrm><a:off x="685800" y="1828800"/><a:ext cx="7772400" cy="4114800"/></a:xfrm></p:spPr>' +
          '<p:txBody><a:bodyPr/><a:lstStyle/>' +
          s.lines.map((l) => `<a:p><a:r><a:rPr lang="zh-CN" sz="2000"/><a:t>${esc(l)}</a:t></a:r></a:p>`).join('') +
          '</p:txBody></p:sp>' +
          '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'
      ),
    });
    files.push({
      name: `ppt/slides/_rels/slide${n}.xml.rels`,
      data: enc(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
          '</Relationships>'
      ),
    });
  });

  files.push({
    name: '[Content_Types].xml',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
        slideOverrides.join('') +
        '</Types>'
    ),
  });
  files.push({
    name: '_rels/.rels',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>' +
        '</Relationships>'
    ),
  });
  const sldIds = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`).join('');
  files.push({
    name: 'ppt/presentation.xml',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
        '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdMaster"/></p:sldMasterIdLst>' +
        `<p:sldIdLst>${sldIds}</p:sldIdLst>` +
        '<p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/>' +
        '</p:presentation>'
    ),
  });
  files.push({
    name: 'ppt/_rels/presentation.xml.rels',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdMaster" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>' +
        presRels.join('') +
        '<Relationship Id="rIdTheme" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>' +
        '</Relationships>'
    ),
  });
  files.push({
    name: 'ppt/slideMasters/slideMaster1.xml',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
        '<p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>' +
        '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' +
        '</p:spTree></p:cSld>' +
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" ' +
        'accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rIdLayout"/></p:sldLayoutIdLst>' +
        '</p:sldMaster>'
    ),
  });
  files.push({
    name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdLayout" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
        '<Relationship Id="rIdTheme" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>' +
        '</Relationships>'
    ),
  });
  files.push({
    name: 'ppt/slideLayouts/slideLayout1.xml',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="obj" preserve="1">' +
        '<p:cSld name="标题和内容"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
        '<p:grpSpPr/></p:spTree></p:cSld>' +
        '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>'
    ),
  });
  files.push({
    name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    data: enc(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdMaster" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>' +
        '</Relationships>'
    ),
  });
  files.push({ name: 'ppt/theme/theme1.xml', data: enc(PPT_THEME) });
  return writeZip(files);
}

/** xlsx → 二维数组（不含 CSV 转义） */
export function xlsxToRows(entries: ZipEntry[]): string[][] {
  const csv = xlsxToCsv(entries);
  return parseCsv(csv);
}

/** 合并多个 xlsx 为一张表（CSV 形式） */
export function xlsxMerge(entriesList: ZipEntry[][]): string {
  return csvMerge(entriesList.map((e, i) => ({ name: `文件${i + 1}`, csv: xlsxToCsv(e) })));
}
