import type { OfficeConfig } from '@/components/tools/OfficeTool';

const DOCX = '.docx';
const XLSX = '.xlsx';
const PPTX = '.pptx';

export const officeMap: Record<string, OfficeConfig> = {
  /* ---------- Word ---------- */
  wordmerge: {
    files: 'many',
    accept: DOCX,
    intro: '把多个 Word 文档按顺序合并为一个，图片一并保留。',
    ops: [{ key: 'word-merge', label: '合并并导出' }],
  },
  word2txt: {
    accept: DOCX,
    intro: '提取 Word 正文纯文本，保留段落结构。',
    ops: [{ key: 'word-text', label: '提取文字' }],
  },
  word2html: {
    accept: DOCX,
    intro: '把 Word 文档转换为 HTML 代码。',
    ops: [{ key: 'word-html', label: '转 HTML' }],
  },
  wordextracttext: {
    accept: DOCX,
    intro: '提取 Word 文档中的全部文字内容。',
    ops: [{ key: 'word-text', label: '提取文字' }],
  },
  wordextractimg: {
    accept: DOCX,
    intro: '提取 Word 文档内嵌的所有图片并打包下载。',
    ops: [{ key: 'word-images', label: '提取图片' }],
  },
  wordextracttable: {
    accept: DOCX,
    intro: '提取 Word 文档中的表格，输出为制表符分隔文本。',
    ops: [{ key: 'word-tables', label: '提取表格' }],
  },
  wordcompress: {
    accept: DOCX,
    intro: '重新打包 Word 文档并用 deflate 压缩，减小体积。',
    ops: [{ key: 'word-compress', label: '压缩并导出' }],
  },
  wordwatermark: {
    accept: DOCX,
    text: true,
    textLabel: '水印文字',
    textPlaceholder: '例如：内部资料 请勿外传',
    intro: '为 Word 文档添加斜向文字水印（WordArt 形状），可正常编辑。',
    ops: [{ key: 'word-watermark', label: '添加水印' }],
  },
  word2image: {
    accept: DOCX,
    intro: '把 Word 文档正文渲染为 PNG 长图。',
    ops: [{ key: 'word-image', label: '导出图片' }],
  },
  wps2word: {
    accept: '.wps,.docx,.doc',
    intro: '把 WPS / Word 文档正文转换为标准 .docx 文件。',
    ops: [{ key: 'wps2word', label: '转换并导出' }],
  },
  wordcompare: {
    files: 2,
    accept: DOCX,
    intro: '对比两个 Word 文档的正文差异，逐行标出新增与删除。',
    ops: [{ key: 'word-compare', label: '对比两份文档' }],
  },
  word2md: {
    accept: DOCX,
    intro: '把 Word 文档转换为 Markdown，标题按样式识别。',
    ops: [{ key: 'word-md', label: '转 Markdown' }],
  },
  wordfanjian: {
    text: true,
    textLabel: '待转换文字',
    textPlaceholder: '输入中文内容',
    intro: '中文简繁互转，同时输出简体与繁体两种结果。',
    ops: [{ key: 'fanjian', label: '转换' }],
  },
  wordpreview: {
    accept: DOCX,
    intro: '在浏览器中预览 Word 文档的排版结构（HTML 形式）。',
    ops: [{ key: 'word-preview', label: '预览文档' }],
  },
  extractlinks: {
    accept: DOCX,
    intro: '提取 Word 文档中的超链接与纯文本网址。',
    ops: [{ key: 'word-links', label: '提取链接' }],
  },

  /* ---------- Excel ---------- */
  excelmerge: {
    files: 'many',
    accept: XLSX,
    intro: '把多个 Excel 工作表按行合并为一张表并导出 xlsx。',
    ops: [{ key: 'excel-merge', label: '合并并导出' }],
  },
  excelsplit: {
    accept: XLSX,
    intro: '按第一列的值把 Excel 拆分为多个文件。',
    ops: [{ key: 'excel-split', label: '拆分并导出' }],
  },
  excel2csv: {
    accept: XLSX,
    intro: '把 Excel 工作表转换为 CSV 文本。',
    ops: [{ key: 'excel-csv', label: '转为 CSV' }],
  },
  csv2excel: {
    text: true,
    textLabel: 'CSV 内容',
    textPlaceholder: '姓名,电话\n张三,13800000000',
    intro: '把 CSV 文本转换为标准 xlsx 工作簿。',
    ops: [{ key: 'csv-xlsx', label: '生成 Excel' }],
  },
  exceldedup: {
    accept: XLSX,
    intro: '删除 Excel 中的完全重复行。',
    ops: [{ key: 'excel-dedupe', label: '去重' }],
  },
  excelcompare: {
    files: 2,
    accept: XLSX,
    intro: '逐行对比两个 Excel 文件的差异。',
    ops: [{ key: 'excel-compare', label: '对比两份表格' }],
  },
  excelextractimg: {
    accept: XLSX,
    intro: '提取 Excel 工作簿中的所有图片。',
    ops: [{ key: 'excel-images', label: '提取图片' }],
  },
  excel2image: {
    accept: XLSX,
    intro: '把 Excel 表格渲染为 PNG 图片。',
    ops: [{ key: 'excel-image', label: '导出图片' }],
  },
  excelpreview: {
    accept: XLSX,
    intro: '在浏览器中预览 Excel 表格内容。',
    ops: [{ key: 'excel-preview', label: '预览表格' }],
  },
  table2excel: {
    text: true,
    textLabel: '网页表格 HTML',
    textPlaceholder: '<table>...</table>',
    intro: '把网页表格 HTML 转换为 Excel 工作簿。',
    ops: [{ key: 'html2excel', label: '生成 Excel' }],
  },
  excel2vcf: {
    accept: XLSX,
    intro: '把 Excel 通讯录表格转换为 vCard 通讯录文件。',
    ops: [{ key: 'excel-vcf', label: '生成通讯录' }],
  },

  /* ---------- PPT ---------- */
  ppt2image: {
    accept: PPTX,
    intro: '把 PPT 每页内容渲染为 PNG 图片。',
    ops: [{ key: 'ppt-image', label: '导出图片' }],
  },
  pptmerge: {
    files: 'many',
    accept: PPTX,
    intro: '把多个 PPT 的页面按顺序合并为一个演示文稿。',
    ops: [{ key: 'ppt-merge', label: '合并并导出' }],
  },
  pptsplit: {
    accept: PPTX,
    intro: '把 PPT 按页拆分为多个独立文件。',
    ops: [{ key: 'ppt-split', label: '拆分并导出' }],
  },
  pptcompress: {
    accept: PPTX,
    intro: '重新打包 PPT 并用 deflate 压缩，减小体积。',
    ops: [{ key: 'ppt-compress', label: '压缩并导出' }],
  },
  pptextracttext: {
    accept: PPTX,
    intro: '提取 PPT 中每一页的文字内容。',
    ops: [{ key: 'ppt-text', label: '提取文字' }],
  },
  pptextractimg: {
    accept: PPTX,
    intro: '提取 PPT 中内嵌的所有图片。',
    ops: [{ key: 'ppt-images', label: '提取图片' }],
  },
  ppt2html: {
    accept: PPTX,
    intro: '把 PPT 转换为 HTML 幻灯片结构。',
    ops: [{ key: 'ppt-html', label: '转 HTML' }],
  },
  pptpreview: {
    accept: PPTX,
    intro: '在浏览器中预览 PPT 的页面结构与文字。',
    ops: [{ key: 'ppt-preview', label: '预览演示' }],
  },
};

export function getOfficeConfig(slug: string): OfficeConfig | undefined {
  return officeMap[slug];
}
