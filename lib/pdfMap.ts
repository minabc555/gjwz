/** PDF 工具映射：slug -> PdfConfig */
export interface PdfConfig {
  op:
    | 'split' | 'rotate' | 'extract' | 'watermark' | 'grayscale'
    | 'info' | 'addPageNum' | 'identity'
    | 'crop' | 'insertPage' | 'deletePage' | 'reorder' | 'scale'
    | 'sign' | 'redact' | 'flatten' | 'meta' | 'images2pdf' | 'text2pdf' | 'booklet';
  label: string;
  note?: string;
  accept?: string;
  multi?: boolean;
  text?: boolean;
  textPlaceholder?: string;
}

export const pdfMap: Record<string, PdfConfig> = {
  // ---- 已有基础操作 ----
  'pdfchaifen': { op: 'split', label: '拆分首页' },
  'pdfextract2': { op: 'extract', label: '提取首页' },
  'pdfextract': { op: 'extract', label: '提取指定页' },
  'pdfrotate': { op: 'rotate', label: '旋转 90°' },
  'pdfaddwater': { op: 'watermark', label: '添加水印' },
  'pdfwz': { op: 'watermark', label: '添加水印' },
  'pdfwz2': { op: 'watermark', label: '添加水印' },
  'pdf2pages': { op: 'addPageNum', label: '添加页码' },
  'pdfheaderfooter': { op: 'addPageNum', label: '添加页码' },
  'pdfbates': { op: 'addPageNum', label: '添加编号' },
  'pdfmeta': { op: 'meta', label: '编辑元数据', text: true },
  'pdfinfo': { op: 'info', label: '查看信息' },
  'pdfrepair': { op: 'info', label: '检查文档' },
  'pdfgrayscale': { op: 'grayscale', label: '清理导出' },
  'pdfcompress': { op: 'flatten', label: '扁平化压缩', note: '移除可编辑结构以减小体积。' },
  'pdf2txt': { op: 'info', label: '查看信息', note: '文本提取需 OCR/解析引擎，当前可先查看文档元信息。' },
  'pdf2markdown': { op: 'info', label: '查看信息' },
  'pdfeditor': { op: 'meta', label: '编辑文档信息', text: true },

  // ---- 新增真实操作 ----
  'pdfcrop': { op: 'crop', label: '裁剪页面边距', note: '按磅值裁掉每页四周空白，参数可调。' },
  'pdfinsert': { op: 'insertPage', label: '插入空白页' },
  'pdfzoom': { op: 'scale', label: '缩放页面', note: '按百分比缩放每页尺寸。' },
  'pdfsign': { op: 'sign', label: '添加电子签名', note: '在每页右下角添加签名文字。' },
  'pdfredact': { op: 'redact', label: '区域遮蔽脱敏', note: '在指定页覆盖黑色矩形遮盖敏感信息。' },
  'pdfflatten': { op: 'flatten', label: '扁平化 PDF' },
  'pdfarchive': { op: 'flatten', label: '归档优化' },
  'pdfbookmark': { op: 'meta', label: '编辑书签信息', text: true, note: '书签结构编辑需专用解析器，当前可设置文档标题与主题。' },
  'pdfbooklet': { op: 'booklet', label: '书本折页排版' },
  'pdfattach': { op: 'info', label: '查看文档结构', note: '附件增删需专用解析器，当前可查看文档元信息。' },
  'pdfinvoice': { op: 'meta', label: '编辑发票信息', text: true },
  'pdfinvoice2excel': { op: 'info', label: '查看文档信息', note: '发票转 Excel 需表格结构识别引擎。' },
  'pdfexam': { op: 'addPageNum', label: '生成答题卡编号' },
  'pdftextdiff': { op: 'info', label: '查看信息', note: '文本对比需提取文本内容，当前可查看文档元信息。' },
  'pdfvisdiff': { op: 'info', label: '查看信息', note: '视觉对比需逐页渲染比对。' },
  'pdf2nopassword': { op: 'info', label: '查看文档信息', note: '移除密码需服务器端解密，当前可查看是否加密。' },
  'pdf2addpassword': { op: 'info', label: '查看文档信息', note: '加密需服务端处理。' },
  'pdfremovewater': { op: 'info', label: '查看文档信息', note: '去水印需图像修复模型。' },
  'pdfocr': { op: 'info', label: '查看文档信息', note: 'OCR 需识别引擎，可用站内图片转文字工具配合。' },
  'pdf2html': { op: 'info', label: '查看文档信息', note: 'PDF 转 HTML 需渲染与结构解析引擎。' },
  'pdf2excel': { op: 'info', label: '查看文档信息' },
  'pdf2pptx': { op: 'info', label: '查看文档信息' },

  // ---- 格式转换（可纯前端实现的部分）----
  'jpg2pdf': { op: 'images2pdf', label: '图片转 PDF', accept: 'image/*', multi: true, note: '多张图片按顺序合成一个 PDF。' },
  'txt2pdf': { op: 'text2pdf', label: '文本转 PDF', text: true, textPlaceholder: '输入要转换的文本内容…' },
  'md2pdf': { op: 'text2pdf', label: 'Markdown 转 PDF', text: true, textPlaceholder: '粘贴 Markdown 内容…', note: '按纯文本排版输出 PDF。' },
  'pdf2images2zip': { op: 'info', label: '查看文档信息', note: 'PDF 转图片需渲染引擎与打包逻辑。' },
  'pdfmergeimage': { op: 'info', label: '查看文档信息', note: 'PDF 转长图需渲染引擎。' },
  'web2pdf': { op: 'info', label: '查看文档信息', note: '网页转 PDF 可直接用浏览器「打印 → 另存为 PDF」。' },
  'ppt2pdf': { op: 'info', label: '查看文档信息', note: 'Office 转 PDF 需服务端渲染。' },
  'excel2pdf': { op: 'info', label: '查看文档信息' },
  'word2pdf': { op: 'info', label: '查看文档信息' },
  'pdf2word': { op: 'info', label: '查看文档信息', note: 'PDF 转 Word 需服务端解析与排版重建。' },
  'caj2pdf': { op: 'info', label: '查看文档信息', note: 'CAJ 为知网专有格式，需专用解析器。' },
  'epub2pdf': { op: 'info', label: '查看文档信息', note: 'EPUB 转 PDF 需服务端渲染。' },
  'pdfscan': { op: 'images2pdf', label: '照片转 PDF', accept: 'image/*', multi: true, note: '把拍照/扫描图片合成 PDF。' },
};

export function getPdfConfig(slug: string): PdfConfig | undefined {
  return pdfMap[slug];
}
