/**
 * 设计 / 前端工具配置表 —— 颜色工具、CSS 调试器、单位换算与图片处理。
 */

export interface ColorItem {
  name: string;
  hex: string;
  pinyin?: string;
}

export const chinaColors: ColorItem[] = [
  { name: '赤', hex: '#C3272B', pinyin: 'chi' },
  { name: '朱砂', hex: '#FF461F', pinyin: 'zhusha' },
  { name: '绯红', hex: '#C73724', pinyin: 'feihong' },
  { name: '胭脂', hex: '#9D2933', pinyin: 'yanzhi' },
  { name: '丹', hex: '#A44445', pinyin: 'dan' },
  { name: '绛紫', hex: '#8C4356', pinyin: 'jiangzi' },
  { name: '牡丹粉红', hex: '#E29DA4', pinyin: 'mudanhong' },
  { name: '藕荷色', hex: '#E7C6D5', pinyin: 'ouhe' },
  { name: '紫', hex: '#7B1FA2', pinyin: 'zi' },
  { name: '葡萄紫', hex: '#4B0082', pinyin: 'putaozi' },
  { name: '藤紫', hex: '#6B3FA0', pinyin: 'tengzi' },
  { name: '鸢尾紫', hex: '#5A4FCF', pinyin: 'yuanweizi' },
  { name: '木兰紫', hex: '#8A6BBE', pinyin: 'mulanzhi' },
  { name: '黛', hex: '#4A4A69', pinyin: 'dai' },
  { name: '藏青', hex: '#243B55', pinyin: 'cangqing' },
  { name: '靛青', hex: '#177CB0', pinyin: 'dianqing' },
  { name: '绀青', hex: '#1B4B8F', pinyin: 'ganqing' },
  { name: '黛蓝', hex: '#425066', pinyin: 'dailan' },
  { name: '竹青', hex: '#789262', pinyin: 'zhuqing' },
  { name: '竹沥绿', hex: '#7AB55C', pinyin: 'zhulilv' },
  { name: '缃色', hex: '#F0A202', pinyin: 'xiangse' },
  { name: '缥碧', hex: '#B8D8D8', pinyin: 'piaobi' },
  { name: '天缥', hex: '#D9EDCD', pinyin: 'tianpiao' },
  { name: '缃叶', hex: '#3A6B35', pinyin: 'xiangye' },
  { name: '葱绿', hex: '#A3DCA3', pinyin: 'conglv' },
  { name: '柳黄', hex: '#E9D26F', pinyin: 'liuhuang' },
  { name: '杏黄', hex: '#F0B27A', pinyin: 'xinghuang' },
  { name: '松花', hex: '#E6C04C', pinyin: 'songhua' },
  { name: '绀青蓝', hex: '#3A5BA0', pinyin: 'ganlan' },
];

export const japanColors: ColorItem[] = [
  { name: '白群', hex: '#FAF5EC', pinyin: 'byakugun' },
  { name: '象牙白', hex: '#FEFAF6', pinyin: 'xiangyabai' },
  { name: '浅葱', hex: '#9FD8C8', pinyin: 'asagi' },
  { name: '瓶覗', hex: '#91A3B0', pinyin: 'kameai' },
  { name: '縹', hex: '#7F9DA6', pinyin: 'hanada' },
  { name: '水浅葱', hex: '#B5D8D0', pinyin: 'mizuasagi' },
  { name: '青碧', hex: '#48B2BF', pinyin: 'seibi' },
  { name: '群青', hex: '#4C5B96', pinyin: 'gunjo' },
  { name: '紺', hex: '#1B2948', pinyin: 'kon' },
  { name: '藍鼠', hex: '#5A7184', pinyin: 'aineko' },
  { name: '深鼠', hex: '#3A3A3A', pinyin: 'fukanezumi' },
  { name: '黒', hex: '#1C1C1C', pinyin: 'kuro' },
  { name: '墨', hex: '#2A2A2A', pinyin: 'sumi' },
  { name: '紅', hex: '#A83931', pinyin: 'kurenai' },
  { name: '朱', hex: '#EB5A47', pinyin: 'shu' },
  { name: '臙脂', hex: '#B94047', pinyin: 'enji' },
  { name: '紅紫', hex: '#8A2E4C', pinyin: 'beni' },
  { name: '葡萄', hex: '#4E2A6E', pinyin: 'fujimuro' },
  { name: '藤', hex: '#665191', pinyin: 'fuji' },
  { name: '薄紫', hex: '#BCA7C8', pinyin: 'usumurasaki' },
  { name: '桔梗', hex: '#564B87', pinyin: 'kikyo' },
  { name: '松葉', hex: '#284734', pinyin: 'matsuba' },
  { name: '深緑', hex: '#24443C', pinyin: 'fukamidori' },
  { name: '萌黄', hex: '#F5E08C', pinyin: 'moegi' },
  { name: '山吹', hex: '#F5DE8B', pinyin: 'yamabuki' },
  { name: '黄桜', hex: '#F7E1A1', pinyin: 'ki-ou' },
  { name: '桜', hex: '#FFD7E0', pinyin: 'sakura' },
  { name: '鳶', hex: '#B9A48C', pinyin: 'tobi' },
  { name: '茶', hex: '#8C6E63', pinyin: 'cha' },
  { name: '飴色', hex: '#F0C27B', pinyin: 'ame' },
  { name: '柿', hex: '#C14F24', pinyin: 'kaki' },
  { name: '黄土', hex: '#A66B3F', pinyin: 'odo' },
];

/** CSS 命名颜色（常用全集） */
export const cssNamedColors: ColorItem[] = [
  { name: 'AliceBlue', hex: '#F0F8FF' }, { name: 'AntiqueWhite', hex: '#FAEBD7' }, { name: 'Aqua', hex: '#00FFFF' },
  { name: 'Aquamarine', hex: '#7FFFD4' }, { name: 'Azure', hex: '#F0FFFF' }, { name: 'Beige', hex: '#F5F5DC' },
  { name: 'Bisque', hex: '#FFE4C4' }, { name: 'Black', hex: '#000000' }, { name: 'BlanchedAlmond', hex: '#FFEBCD' },
  { name: 'Blue', hex: '#0000FF' }, { name: 'BlueViolet', hex: '#8A2BE2' }, { name: 'Brown', hex: '#A52A2A' },
  { name: 'BurlyWood', hex: '#DEB887' }, { name: 'CadetBlue', hex: '#5F9EA0' }, { name: 'Chartreuse', hex: '#7FFF00' },
  { name: 'Chocolate', hex: '#D2691E' }, { name: 'Coral', hex: '#FF7F50' }, { name: 'CornflowerBlue', hex: '#6495ED' },
  { name: 'Cornsilk', hex: '#FFF8DC' }, { name: 'Crimson', hex: '#DC143C' }, { name: 'Cyan', hex: '#00FFFF' },
  { name: 'DarkBlue', hex: '#00008B' }, { name: 'DarkCyan', hex: '#008B8B' }, { name: 'DarkGoldenrod', hex: '#B8860B' },
  { name: 'DarkGray', hex: '#A9A9A9' }, { name: 'DarkGreen', hex: '#006400' }, { name: 'DarkKhaki', hex: '#BDB76B' },
  { name: 'DarkMagenta', hex: '#8B008B' }, { name: 'DarkOliveGreen', hex: '#556B2F' }, { name: 'DarkOrange', hex: '#FF8C00' },
  { name: 'DarkOrchid', hex: '#9932CC' }, { name: 'DarkRed', hex: '#8B0000' }, { name: 'DarkSalmon', hex: '#E9967A' },
  { name: 'DarkSeaGreen', hex: '#8FBC8F' }, { name: 'DarkSlateBlue', hex: '#483D8B' }, { name: 'DarkSlateGray', hex: '#2F4F4F' },
  { name: 'DarkTurquoise', hex: '#00CED1' }, { name: 'DarkViolet', hex: '#9400D3' }, { name: 'DeepPink', hex: '#FF1493' },
  { name: 'DeepSkyBlue', hex: '#00BFFF' }, { name: 'DimGray', hex: '#696969' }, { name: 'DodgerBlue', hex: '#1E90FF' },
  { name: 'Firebrick', hex: '#B22222' }, { name: 'FloralWhite', hex: '#FFFAF0' }, { name: 'ForestGreen', hex: '#228B22' },
  { name: 'Fuchsia', hex: '#FF00FF' }, { name: 'Gainsboro', hex: '#DCDCDC' }, { name: 'GhostWhite', hex: '#F8F8FF' },
  { name: 'Gold', hex: '#FFD700' }, { name: 'Goldenrod', hex: '#DAA520' }, { name: 'Gray', hex: '#808080' },
  { name: 'Green', hex: '#008000' }, { name: 'GreenYellow', hex: '#ADFF2F' }, { name: 'Honeydew', hex: '#F0FFF0' },
  { name: 'HotPink', hex: '#FF69B4' }, { name: 'IndianRed', hex: '#CD5C5C' }, { name: 'Indigo', hex: '#4B0082' },
  { name: 'Ivory', hex: '#FFFFF0' }, { name: 'Khaki', hex: '#F0E68C' }, { name: 'Lavender', hex: '#E6E6FA' },
  { name: 'LavenderBlush', hex: '#FFF0F5' }, { name: 'LawnGreen', hex: '#7CFC00' }, { name: 'LemonChiffon', hex: '#FFFACD' },
  { name: 'LightBlue', hex: '#ADD8E6' }, { name: 'LightCoral', hex: '#F08080' }, { name: 'LightCyan', hex: '#E0FFFF' },
  { name: 'LightGoldenrodYellow', hex: '#FAFAD2' }, { name: 'LightGray', hex: '#D3D3D3' }, { name: 'LightGreen', hex: '#90EE90' },
  { name: 'LightPink', hex: '#FFB6C1' }, { name: 'LightSalmon', hex: '#FFA07A' }, { name: 'LightSeaGreen', hex: '#20B2AA' },
  { name: 'LightSkyBlue', hex: '#87CEFA' }, { name: 'LightSlateGray', hex: '#778899' }, { name: 'LightSteelBlue', hex: '#B0C4DE' },
  { name: 'LightYellow', hex: '#FFFFE0' }, { name: 'Lime', hex: '#00FF00' }, { name: 'LimeGreen', hex: '#32CD32' },
  { name: 'Linen', hex: '#FAF0E6' }, { name: 'Magenta', hex: '#FF00FF' }, { name: 'Maroon', hex: '#800000' },
  { name: 'MediumAquamarine', hex: '#66CDAA' }, { name: 'MediumBlue', hex: '#0000CD' }, { name: 'MediumOrchid', hex: '#BA55D3' },
  { name: 'MediumPurple', hex: '#9370DB' }, { name: 'MediumSeaGreen', hex: '#3CB371' }, { name: 'MediumSlateBlue', hex: '#7B68EE' },
  { name: 'MediumSpringGreen', hex: '#00FA9A' }, { name: 'MediumTurquoise', hex: '#48D1CC' }, { name: 'MediumVioletRed', hex: '#C71585' },
  { name: 'MidnightBlue', hex: '#191970' }, { name: 'MintCream', hex: '#F5FFFA' }, { name: 'MistyRose', hex: '#FFE4E1' },
  { name: 'Moccasin', hex: '#FFE4B5' }, { name: 'NavajoWhite', hex: '#FFDEAD' }, { name: 'Navy', hex: '#000080' },
  { name: 'OldLace', hex: '#FDF5E6' }, { name: 'Olive', hex: '#808000' }, { name: 'OliveDrab', hex: '#6B8E23' },
  { name: 'Orange', hex: '#FFA500' }, { name: 'OrangeRed', hex: '#FF4500' }, { name: 'Orchid', hex: '#DA70D6' },
  { name: 'PaleGoldenrod', hex: '#EEE8AA' }, { name: 'PaleGreen', hex: '#98FB98' }, { name: 'PaleTurquoise', hex: '#AFEEEE' },
  { name: 'PaleVioletRed', hex: '#DB7093' }, { name: 'PapayaWhip', hex: '#FFEFD5' }, { name: 'PeachPuff', hex: '#FFDAB9' },
  { name: 'Peru', hex: '#CD853F' }, { name: 'Pink', hex: '#FFC0CB' }, { name: 'Plum', hex: '#DDA0DD' },
  { name: 'PowderBlue', hex: '#B0E0E6' }, { name: 'Purple', hex: '#800080' }, { name: 'RebeccaPurple', hex: '#663399' },
  { name: 'Red', hex: '#FF0000' }, { name: 'RosyBrown', hex: '#BC8F8F' }, { name: 'RoyalBlue', hex: '#4169E1' },
  { name: 'SaddleBrown', hex: '#8B4513' }, { name: 'Salmon', hex: '#FA8072' }, { name: 'SandyBrown', hex: '#F4A460' },
  { name: 'SeaGreen', hex: '#2E8B57' }, { name: 'Seashell', hex: '#FFF5EE' }, { name: 'Sienna', hex: '#A0522D' },
  { name: 'Silver', hex: '#C0C0C0' }, { name: 'SkyBlue', hex: '#87CEEB' }, { name: 'SlateBlue', hex: '#6A5ACD' },
  { name: 'SlateGray', hex: '#708090' }, { name: 'Snow', hex: '#FFFAFA' }, { name: 'SpringGreen', hex: '#00FF7F' },
  { name: 'SteelBlue', hex: '#4682B4' }, { name: 'Tan', hex: '#D2B48C' }, { name: 'Teal', hex: '#008080' },
  { name: 'Thistle', hex: '#D8BFD8' }, { name: 'Tomato', hex: '#FF6347' }, { name: 'Turquoise', hex: '#40E0D0' },
  { name: 'Violet', hex: '#EE82EE' }, { name: 'Wheat', hex: '#F5DEB3' }, { name: 'White', hex: '#FFFFFF' },
  { name: 'WhiteSmoke', hex: '#F5F5F5' }, { name: 'Yellow', hex: '#FFFF00' }, { name: 'YellowGreen', hex: '#9ACD32' },
];

/** 网页安全色（216 色）由 RGB 各取 00/33/66/99/CC/FF 生成 */
export const webSafePalette: string[] = (() => {
  const steps = ['00', '33', '66', '99', 'CC', 'FF'];
  const out: string[] = [];
  for (const r of steps) for (const g of steps) for (const b of steps) out.push(`#${r}${g}${b}`);
  return out;
})();

/** 屏幕尺寸规范（CSS 媒体查询常用断点） */
export const screenSizes: string[][] = [
  ['超小屏', '≤ 320px', 'iPhone SE 等小屏手机', '@media (max-width: 320px)'],
  ['手机', '321 ~ 414px', 'iPhone 8 ~ 14 Pro Max', '@media (max-width: 414px)'],
  ['大屏手机', '415 ~ 540px', 'iPhone Pro Max / 折叠屏', '@media (max-width: 540px)'],
  ['平板', '541 ~ 768px', 'iPad mini / 竖屏平板', '@media (max-width: 768px)'],
  ['平板横屏', '769 ~ 1024px', 'iPad Pro 竖屏', '@media (max-width: 1024px)'],
  ['笔记本', '1025 ~ 1280px', '13~15 寸笔记本', '@media (max-width: 1280px)'],
  ['桌面', '1281 ~ 1920px', '常规显示器', '@media (min-width: 1281px)'],
  ['大屏', '≥ 1921px', '2K / 4K 显示器', '@media (min-width: 1921px)'],
];

export type DesignKind =
  | 'table'
  | 'webSafe'
  | 'palette'
  | 'colorConvert'
  | 'colorMix'
  | 'contrast'
  | 'css'
  | 'pxem'
  | 'pixel'
  | 'viewport'
  | 'pickColor'
  | 'radiusImage'
  | 'appIcon'
  | 'placeholder';

export interface DesignConfig {
  kind: DesignKind;
  title: string;
  intro?: string;
  /** table 类型的数据 */
  columns?: string[];
  rows?: string[][];
  /** css 类型 */
  cssType?: 'shadow' | 'textShadow' | 'textStroke' | 'radius' | 'gradient' | 'transform';
  /** pxem 基准字号 */
  baseFontSize?: number;
  /** placeholder / appIcon 预设尺寸 */
  sizes?: number[];
}
