'use client';

import dynamic from 'next/dynamic';
import PlannedTool from './PlannedTool';
import GenericTool from './GenericTool';
import DataTable from './DataTable';
import ImageTool from './ImageTool';
import PdfTool from './PdfTool';
import AudioTool from './AudioTool';
import PrintSheet from './PrintSheet';
import VideoTool from './VideoTool';
import IdPhotoTool from './IdPhotoTool';
import ScreenRecordTool from './ScreenRecordTool';
import CalcTool from './CalcTool';
import DesignTool from './DesignTool';
import DevTool from './DevTool';
import FunTool from './FunTool';
import OfficeTool from './OfficeTool';
import { genericMap } from '@/lib/genericMap';
import { getCalcConfig } from '@/lib/calcMap';
import { getDesignConfig } from '@/lib/designMap';
import { getDevConfig } from '@/lib/devMap';
import { getFunConfig } from '@/lib/funMap';
import { getOfficeConfig } from '@/lib/officeMap';
import { getRefTable } from '@/lib/refData';
import { getImageConfig } from '@/lib/imageMap';
import { getPdfConfig } from '@/lib/pdfMap';
import { getAudioConfig } from '@/lib/audioMap';
import { getPrintConfig } from '@/lib/printMap';
import { getVideoConfig } from '@/lib/videoMap';

/** 专用组件：slug -> 组件（优先级最高） */
const registry: Record<string, React.ComponentType> = {
  'json-format': dynamic(() => import('./JsonFormat')),
  base64: dynamic(() => import('./Base64Tool')),
  'image-compress': dynamic(() => import('./ImageCompress')),
  qrcode: dynamic(() => import('./QrcodeTool')),
  'text-counter': dynamic(() => import('./TextCounter')),
  'md2html': dynamic(() => import('./Md2Html')),
  'url-encode': dynamic(() => import('./UrlEncode')),
  timestamp: dynamic(() => import('./TimestampTool')),
  'pdf-merge': dynamic(() => import('./PdfMerge')),
  text2voice: dynamic(() => import('./TtsTool')),
  // 原始 slug 别名
  json: dynamic(() => import('./JsonFormat')),
  base64img: dynamic(() => import('./Base64Tool')),
  imagecompress: dynamic(() => import('./ImageCompress')),
  imgcompress100kb: dynamic(() => import('./ImageCompress')),
  imgcompresskb: dynamic(() => import('./ImageCompress')),
  imgcompress200kb: dynamic(() => import('./ImageCompress')),
  imgcompress500kb: dynamic(() => import('./ImageCompress')),
  imgcompress1mb: dynamic(() => import('./ImageCompress')),
  qrcodegen: dynamic(() => import('./QrcodeTool')),
  texttongji: dynamic(() => import('./TextCounter')),
  urlencode: dynamic(() => import('./UrlEncode')),
  pdfhb: dynamic(() => import('./PdfMerge')),
  qrcoderead: dynamic(() => import('./QrcodeTool')),
  itwords: dynamic(() => import('./TtsTool')),
  idphotos: dynamic(() => import('./IdPhotoTool')),
  bihua: dynamic(() => import('./StrokeTool')),
};

export default function ToolRenderer({ slug }: { slug: string }) {
  // 1) 专用组件
  const Tool = registry[slug];
  if (Tool) {
    return <div className="tool-panel"><Tool /></div>;
  }

  // 2) 对照表数据
  const ref = getRefTable(slug);
  if (ref) return <DataTable data={ref} />;

  // 2.5) 打印纸 / 表格生成器
  const sheet = getPrintConfig(slug);
  if (sheet) return <PrintSheet config={sheet} />;

  // 3) 图片处理
  const img = getImageConfig(slug);
  if (img) return <ImageTool {...img} />;

  // 3.5) PDF 处理
  const pdf = getPdfConfig(slug);
  if (pdf) return <PdfTool {...pdf} />;

  // 3.8) 音频处理
  const audio = getAudioConfig(slug);
  if (audio) return <AudioTool {...audio} />;

  // 3.9) 视频处理（FFmpeg.wasm）
  const video = getVideoConfig(slug);
  if (video) return <VideoTool {...video} />;

  // 4) 开发者工具引擎（代码生成 / 格式化 / 转义 / 生成器）
  const dev = getDevConfig(slug);
  if (dev) return <DevTool config={dev} />;

  // 4.1) 计算器引擎（公式型工具：单位换算 / 健康 / 财务 / 日期 / 装修）
  const calc = getCalcConfig(slug);
  if (calc) return <CalcTool config={calc} />;

  // 4.2) 设计 / 前端工具（颜色、CSS 调试、图片处理）
  const design = getDesignConfig(slug);
  if (design) return <DesignTool config={design} />;

  // 4.3) 趣味 / 模板工具
  const fun = getFunConfig(slug);
  if (fun) return <FunTool config={fun} />;

  // 4.35) Office 文档工具（Word / Excel / PPT 解析、转换、合并）
  const office = getOfficeConfig(slug);
  if (office) return <OfficeTool config={office} />;

  // 4.4) 通用文本/编码/计算
  const cfg = genericMap[slug];
  if (cfg) return <GenericTool {...cfg} />;

  // 4.5) 专用单页工具
  if (slug === 'idphoto') return <IdPhotoTool />;
  if (slug === 'onlinepm') return <ScreenRecordTool />;

  // 5) 占位
  return <PlannedTool slug={slug} />;
}
