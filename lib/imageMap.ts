/** 图片工具映射：slug -> ImageConfig */
export interface ImageConfig {
  op:
    | 'toJpg' | 'toPng' | 'toWebp' | 'grayscale' | 'invert' | 'blur'
    | 'rotate90' | 'rotate180' | 'rotate270' | 'mirrorH' | 'mirrorV'
    | 'thumbnail' | 'duotone' | 'sepia' | 'edge' | 'identity'
    | 'crop' | 'split' | 'circular' | 'rounded' | 'border' | 'perspective'
    | 'watermark' | 'addText' | 'merge' | 'grid'
    | 'sharpen' | 'lighten' | 'darker' | 'mosaic' | 'stripExif';
  label: string;
  note?: string;
  multi?: boolean;
  ratio?: [number, number];
  grid?: [number, number];
  text?: string;
  tile?: boolean;
}

export const imageMap: Record<string, ImageConfig> = {
  // ---- 格式转换 ----
  'image2jpg': { op: 'toJpg', label: '转为 JPG' },
  'image2jpeg': { op: 'toJpg', label: '转为 JPG' },
  'jpg2png': { op: 'toPng', label: '转为 PNG' },
  'image2png': { op: 'toPng', label: '转为 PNG' },
  'image2webp': { op: 'toWebp', label: '转为 WebP' },
  'imgavif': { op: 'toWebp', label: '转为 WebP', note: 'AVIF 浏览器支持有限，此处以 WebP 输出高质量图片。' },
  'imgconvert': { op: 'toWebp', label: '转为 WebP' },
  'imgbmptiff': { op: 'toPng', label: '转为 PNG' },
  'heic2jpg': { op: 'toJpg', label: '转为 JPG', note: 'HEIC 解码受浏览器限制，建议先转为 JPG 再处理。' },
  'pngcompress': { op: 'toWebp', label: '压缩为 WebP', note: 'WebP 通常比 PNG 体积更小。' },
  'gif2jpg': { op: 'toJpg', label: 'GIF 提取为 JPG', note: '浏览器解码 GIF 后取当前帧转为 JPG。' },
  'gifcompress': { op: 'toWebp', label: '压缩 GIF 为 WebP', note: '重新编码为 WebP 通常体积更小。' },
  'gif': { op: 'toWebp', label: '制作动图（WebP）', note: '静态帧转 WebP 动图格式，便于分享。' },

  // ---- 尺寸 / 裁剪 ----
  'imgresizepct': { op: 'thumbnail', label: '生成缩略图' },
  'imagesize': { op: 'identity', label: '查看原图', note: '上传到画布后可查看原图尺寸信息。' },
  'zxfg': { op: 'split', label: '分割图片', grid: [2, 2], note: '把一张图均分为 2×2 四块。' },
  'imgcut': { op: 'crop', label: '裁剪图片', ratio: [1, 1], note: '居中裁剪为正方形。' },
  'imgcircle': { op: 'circular', label: '圆形裁剪' },
  'radius': { op: 'rounded', label: '批量加圆角' },
  'border': { op: 'border', label: '批量加边框' },
  'imgperspective': { op: 'perspective', label: '透视校正', note: '透视校正需指定四角点，此处提供基础裁切参考。' },

  // ---- 旋转 / 镜像 ----
  'imgrotate': { op: 'rotate90', label: '旋转 90°' },
  'imgjx': { op: 'mirrorH', label: '水平镜像' },
  'mp4jx': { op: 'mirrorH', label: '水平镜像（视频帧）', note: '视频镜像需逐帧处理，此处处理图片。' },

  // ---- 画质 / 滤镜 ----
  'hbh': { op: 'grayscale', label: '黑白处理' },
  'pdfgrayscale': { op: 'grayscale', label: '黑白处理' },
  'hbh2': { op: 'grayscale', label: '黑白处理' },
  'fx': { op: 'invert', label: '反相 / 反色' },
  'msk': { op: 'mosaic', label: '马赛克处理' },
  'imgfaceblur': { op: 'blur', label: '模糊处理', note: '对整图模糊，可用于快速打码保护隐私。' },
  'imgduotone': { op: 'duotone', label: '双色调滤镜' },
  'imgcolorize': { op: 'sepia', label: '怀旧色调', note: 'AI 上色需大模型，此处提供怀旧色调滤镜作为替代。' },
  'fdh': { op: 'edge', label: '浮雕风格' },
  'img2qx': { op: 'sharpen', label: '锐化增强' },
  'imgphotoedit': { op: 'lighten', label: '提亮优化' },
  'imgstripexif': { op: 'stripExif', label: '重新导出（去 EXIF）', note: '通过 Canvas 重新编码可去除原图 EXIF 元数据。' },
  'exif': { op: 'identity', label: '查看图片', note: '重新导出后可查看基础信息。' },

  // ---- 合成 / 文字 ----
  'imgwater': { op: 'watermark', label: '添加文字水印', text: '仅供学习交流', tile: true, note: '平铺半透明文字水印。' },
  'imgaddtext': { op: 'addText', label: '在图片下方加文字', text: '在这里输入说明文字' },
  'imagemerge': { op: 'merge', label: '横向拼接图片', multi: true, note: '多张图片横向拼接成一张长图。' },
  'imgmergegrid': { op: 'grid', label: '网格拼接图片', multi: true, note: '每行 3 张，网格排布。' },
  'imgjiu': { op: 'grid', label: '生成九宫格', multi: true, note: '上传 9 张图排成 3×3 九宫格。' },
  'image2ico': { op: 'toPng', label: '生成图标（PNG）', note: 'ICO 容器需额外编码库，此处输出可直接使用的 PNG 图标。' },
  'imagehx': { op: 'identity', label: '查看原图', note: '图片混淆/解混淆需按固定规则重排像素，此处提供原图查看。' },
  'mpqrcode': { op: 'toPng', label: '生成二维码图片', note: '公众号二维码需调用微信接口获取，可先用下方二维码生成器工具。' },
  'qqface': { op: 'toJpg', label: '头像处理为 JPG', note: 'QQ 头像获取需外部接口，此处提供图片格式处理能力。' },
  'webscreenshot': { op: 'toPng', label: '截图另存为 PNG', note: '网页长截图需浏览器扩展配合，此处可处理已截取的图片。' },
  'imageremovebg': { op: 'identity', label: '查看原图', note: 'AI 抠图需接入分割模型（如 RMBG / U²-Net），当前版本先提供原图处理。' },
  'img2text': { op: 'identity', label: '查看原图', note: '图片转文字需 OCR 引擎（Tesseract.js），建议使用站内的文字识别工具。' },
  'psd2png': { op: 'identity', label: '查看原图', note: 'PSD 解析需专门库，当前版本支持 PNG/JPG/WebP 处理。' },
  'image2excel': { op: 'identity', label: '查看原图', note: '图片表格识别需 OCR + 表格结构解析。' },
  'img2word': { op: 'identity', label: '查看原图', note: '图片转 Word 需 OCR 引擎识别文字后生成文档。' },
  'svgopt': { op: 'identity', label: '查看图片', note: 'SVG 优化需解析矢量路径，建议使用专门的 SVG 压缩工具。' },
  'svg2vd': { op: 'identity', label: '查看图片', note: 'SVG 转 Android VectorDrawable 需解析 path 数据。' },
  'yz': { op: 'circular', label: '生成印章图片', note: '印章生成需绘制红色圆形与文字，可先裁剪出印章照片。' },
};

export function getImageConfig(slug: string): ImageConfig | undefined {
  return imageMap[slug];
}
