import {
  chinaColors, japanColors, cssNamedColors, screenSizes,
  type DesignConfig,
} from './designData';

function hexToRgbStr(hex: string): string {
  const h = hex.replace('#', '');
  return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})`;
}

export const designMap: Record<string, DesignConfig> = {
  chinacolor: {
    kind: 'table', title: '中国传统色彩',
    intro: '中国传统色名与色值对照，点击可复制。',
    columns: ['色名', '色值', 'RGB', '拼音'],
    rows: chinaColors.map((c) => [c.name, c.hex, hexToRgbStr(c.hex), c.pinyin || '']),
  },
  jpcolor: {
    kind: 'table', title: '日本传统色彩',
    intro: '日本传统色名（含源语名）与色值对照。',
    columns: ['色名', '色值', 'RGB', '罗马音'],
    rows: japanColors.map((c) => [c.name, c.hex, hexToRgbStr(c.hex), c.pinyin || '']),
  },
  webcolor: {
    kind: 'table', title: '网页常用色彩',
    intro: 'CSS 命名颜色全集，可直接用于 CSS。',
    columns: ['颜色名', '色值', 'RGB'],
    rows: cssNamedColors.map((c) => [c.name, c.hex, hexToRgbStr(c.hex)]),
  },
  rgbcolor: {
    kind: 'table', title: 'RGB 颜色参考',
    intro: '基本 16 色与常用 RGB 色值对照。',
    columns: ['颜色名', '色值', 'RGB'],
    rows: cssNamedColors.slice(0, 32).map((c) => [c.name, c.hex, hexToRgbStr(c.hex)]),
  },
  tiaose: {
    kind: 'palette', title: '调色板',
    intro: '输入一个基准色，生成明暗梯度、互补色、邻近色与三角配色方案。',
  },
  color: {
    kind: 'colorConvert', title: '颜色值转换',
    intro: 'HEX / RGB / RGBA / HSL / CMYK 互转。',
  },
  'Between_color': {
    kind: 'colorMix', title: '中间色计算',
    intro: '计算两个颜色之间的混合色与中间值。',
  },
  'safe-color': {
    kind: 'webSafe', title: 'WEB 安全色',
    intro: '216 种在所有浏览器上都能稳定显示的安全色。',
  },
  imgcolor: {
    kind: 'pickColor', title: '传图识色',
    intro: '上传图片后点击任意位置即可取色。',
  },
  xfs: {
    kind: 'colorMix', title: '相反颜色取色计算',
    intro: '计算颜色的反色（补色），常用于阴影与高亮。',
  },
  textbackgroundcolor: {
    kind: 'contrast', title: '文字背景色计算',
    intro: '计算文字与背景的对比度，判断是否符合 WCAG 无障碍标准。',
  },
  mix2color: {
    kind: 'colorMix', title: '二颜色混合器',
    intro: '按比例混合两种颜色。',
  },
  mixcolor: {
    kind: 'colorMix', title: 'RGB 三原色组合颜色计算',
    intro: '红绿蓝按比例混合得到目标色。',
  },
  'color-matcher': {
    kind: 'contrast', title: '颜色匹配度计算',
    intro: '计算两组颜色的差异程度与对比度。',
  },
  'css3-transform': {
    kind: 'css', cssType: 'transform', title: 'CSS3 transform 调试',
    intro: '实时预览 translate / rotate / scale 并生成 CSS 代码。',
  },
  'css-boxshadow': {
    kind: 'css', cssType: 'shadow', title: 'CSS3 Box Shadow 调试',
    intro: '实时预览盒阴影参数并生成 CSS 代码。',
  },
  'css3-textshadow': {
    kind: 'css', cssType: 'textShadow', title: 'CSS3 Text Shadow 调试',
    intro: '实时预览文字阴影并生成 CSS 代码。',
  },
  'css3-textstroke': {
    kind: 'css', cssType: 'textStroke', title: 'CSS3 Text Stroke 文本描边',
    intro: '实时预览文字描边（-webkit-text-stroke）并生成代码。',
  },
  'css3-borderradius': {
    kind: 'css', cssType: 'radius', title: 'CSS3 border-radius 圆角调试',
    intro: '实时预览圆角效果并生成 CSS 代码。',
  },
  'css3-LinearGradients': {
    kind: 'css', cssType: 'gradient', title: 'Linear Gradients 线性渐变调试',
    intro: '实时预览线性渐变并生成 CSS 代码。',
  },
  cssjbcolor: {
    kind: 'css', cssType: 'gradient', title: 'CSS 背景渐变代码生成',
    intro: '生成可直接使用的 linear-gradient 背景样式。',
  },
  viewport: {
    kind: 'viewport', title: '视口尺寸检测器',
    intro: '实时检测当前浏览器视口尺寸与断点归属。',
  },
  pixel2cm: {
    kind: 'pixel', title: '像素尺寸与厘米/英寸换算',
    intro: '按 DPI 把像素换算成实际打印尺寸。',
  },
  ex2px: {
    kind: 'pxem', title: 'PX 转 EM / EM 转 PX',
    intro: '按根字号换算 px、em、rem、pt。',
    baseFontSize: 16,
  },
  ppi: {
    kind: 'pixel', title: 'PPI 计算',
    intro: '按像素与 DPI 换算物理尺寸。',
  },
  sizegf: {
    kind: 'table', title: '屏幕尺寸规范大全',
    intro: '主流设备宽度区间与对应的媒体查询写法。',
    columns: ['名称', '宽度区间', '典型设备', '媒体查询'],
    rows: screenSizes,
  },
  imgradius: {
    kind: 'radiusImage', title: '圆角图片制作',
    intro: '上传图片生成带圆角的透明 PNG。',
  },
  appicon: {
    kind: 'appIcon', title: '一键生成所有尺寸的应用图标',
    intro: '上传 1024×1024 方形图标，生成各平台常用尺寸 PNG。',
    sizes: [16, 32, 48, 64, 96, 128, 180, 192, 256, 512, 1024],
  },
  imageholder: {
    kind: 'placeholder', title: '占位图片生成',
    intro: '按尺寸与文字生成 SVG 占位图，可下载使用。',
  },
};

export function getDesignConfig(slug: string): DesignConfig | undefined {
  return designMap[slug];
}
