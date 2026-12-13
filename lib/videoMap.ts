/** 视频工具映射：slug -> VideoConfig */
export interface VideoConfig {
  op: 'convert' | 'extractAudio' | 'compress' | 'rotate' | 'reverse' | 'speed' | 'toGif' | 'mirror' | 'watermarkRemove' | 'screenshot';
  label: string;
  note?: string;
  format?: string;
  size?: [number, number];
}

export const videoMap: Record<string, VideoConfig> = {
  // 格式转换
  's2mp4': { op: 'convert', label: '转为 MP4', format: 'mp4' },
  's2avi': { op: 'convert', label: '转为 AVI', format: 'avi' },
  's2mov': { op: 'convert', label: '转为 MOV', format: 'mov' },
  's23gp': { op: 'convert', label: '转为 3GP', format: '3gp' },
  's2flv': { op: 'convert', label: '转为 FLV', format: 'flv' },
  'mp42mkt': { op: 'convert', label: '转为 MKT', format: 'mp4' },
  'mp42webm': { op: 'convert', label: '转为 WebM', format: 'webm' },
  'mp42mpg': { op: 'convert', label: '转为 MPG', format: 'mp4' },
  'gif2mp4': { op: 'convert', label: 'GIF 转 MP4', format: 'mp4' },
  'mp42gif': { op: 'toGif', label: 'MP4 转 GIF', format: 'gif', note: '抽帧生成 GIF，帧率 10fps 以控制体积。' },
  // 音频提取
  'mp42mp3': { op: 'extractAudio', label: '提取音频 MP3', format: 'mp3' },
  // 压缩
  'videocompress': { op: 'compress', label: '压缩视频', format: 'mp4', size: [1280, 720], note: '输出 720p / CRF30，体积通常降到原文件的 20%-40%。' },
  // 旋转 / 镜像 / 倒放
  'videoxz': { op: 'rotate', label: '视频旋转 90°', format: 'mp4' },
  'mp4daofang': { op: 'reverse', label: '视频倒放', format: 'mp4', note: '倒放需要完整解码，耗时较长。' },
  'mp4jx': { op: 'mirror', label: '视频水平镜像', format: 'mp4' },
  // 变速
  'mp4speed': { op: 'speed', label: '视频加速播放', format: 'mp4', note: '当前为 2 倍速（音视频同步调整）。' },
  // 去水印
  'videowater': { op: 'watermarkRemove', label: '视频去水印', format: 'mp4', note: '使用 delogo 滤镜去除左上角固定位置水印，可根据水印位置调整参数。' },
  // 截图
  'screenshot': { op: 'screenshot', label: '视频截帧', note: '直接用浏览器解码取首帧，无需 FFmpeg 核心。' },
};

export function getVideoConfig(slug: string): VideoConfig | undefined {
  return videoMap[slug];
}
