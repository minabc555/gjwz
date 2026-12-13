import type { CalcConfig } from './types';
import { num } from './units';

/** 装修材料用量计算 */
export const materialCalculators: Record<string, CalcConfig> = {
  tuliao: {
    intro: '涂料用量 = 墙顶面积 ÷ 涂布率 × 遍数（底漆 + 面漆分开计算）。',
    fields: [
      { key: 'area', label: '墙顶面积', type: 'number', unit: 'm²', required: true },
      { key: 'cover', label: '涂布率', type: 'number', unit: 'm²/L', default: '10', required: true },
      { key: 'times', label: '面漆遍数', type: 'number', unit: '遍', default: '2', required: true },
      { key: 'base', label: '是否含底漆', type: 'select', default: '含', options: [{ label: '含底漆', value: '含' }, { label: '不含底漆', value: '不含' }] },
    ],
    calc: (v) => {
      const area = Number(v.area), cover = Number(v.cover), times = Number(v.times);
      const face = (area / cover) * times;
      const base = v.base === '含' ? (area / cover) * 1 : 0;
      const total = face + base;
      return [
        { label: '涂料总用量', value: `${num(total, 1)} L`, primary: true },
        { label: '面漆用量', value: `${num(face, 1)} L（${times} 遍）` },
        { label: '底漆用量', value: v.base === '含' ? `${num(base, 1)} L（1 遍）` : '未计算' },
        { label: '按 18L/桶估算', value: `约 ${num(total / 18, 1)} 桶` },
        { label: '建议余量', value: `再预留 10%（约 ${num((total * 0.1), 1)} L）` },
      ];
    },
  },

  qiangzhuan: {
    intro: '墙砖用量 = 铺贴面积 ÷ 单砖面积 × (1 + 损耗率)。',
    fields: [
      { key: 'area', label: '铺贴面积', type: 'number', unit: 'm²', required: true },
      { key: 'lw', label: '砖长', type: 'number', unit: 'mm', default: '300', required: true },
      { key: 'lh', label: '砖宽', type: 'number', unit: 'mm', default: '300', required: true },
      { key: 'loss', label: '损耗率', type: 'number', unit: '%', default: '5', required: true },
    ],
    calc: (v) => {
      const area = Number(v.area);
      const unit = (Number(v.lw) / 1000) * (Number(v.lh) / 1000);
      const loss = Number(v.loss) / 100;
      const need = (area / unit) * (1 + loss);
      return [
        { label: '预计用砖量', value: `${num(Math.ceil(need))} 块`, primary: true },
        { label: '单砖面积', value: `${num(unit, 3)} m²` },
        { label: '不含损耗', value: `${num(Math.ceil(area / unit))} 块` },
        { label: '含损耗增加', value: `${num(Math.ceil(need) - Math.ceil(area / unit))} 块` },
      ];
    },
  },

  dizhuan: {
    intro: '地砖用量 = 铺贴面积 ÷ 单砖面积 × (1 + 损耗率)。',
    fields: [
      { key: 'area', label: '铺贴面积', type: 'number', unit: 'm²', required: true },
      { key: 'lw', label: '砖长', type: 'number', unit: 'mm', default: '600', required: true },
      { key: 'lh', label: '砖宽', type: 'number', unit: 'mm', default: '600', required: true },
      { key: 'loss', label: '损耗率', type: 'number', unit: '%', default: '5', required: true },
    ],
    calc: (v) => {
      const area = Number(v.area);
      const unit = (Number(v.lw) / 1000) * (Number(v.lh) / 1000);
      const loss = Number(v.loss) / 100;
      const need = (area / unit) * (1 + loss);
      return [
        { label: '预计用砖量', value: `${num(Math.ceil(need))} 块`, primary: true },
        { label: '单砖面积', value: `${num(unit, 3)} m²` },
        { label: '按箱估算', value: `常见 3 片/箱 → 约 ${num(Math.ceil(need / 3))} 箱` },
      ];
    },
  },

  diban: {
    intro: '地板用量 = 铺装面积 ÷ 每箱面积，再按 8% 损耗调整。',
    fields: [
      { key: 'area', label: '铺装面积', type: 'number', unit: 'm²', required: true },
      { key: 'box', label: '每箱面积', type: 'number', unit: 'm²/箱', default: '2.2', required: true },
      { key: 'loss', label: '损耗率', type: 'number', unit: '%', default: '8' },
    ],
    calc: (v) => {
      const area = Number(v.area), box = Number(v.box);
      const boxes = (area / box) * (1 + Number(v.loss) / 100);
      return [
        { label: '需要箱数', value: `${num(Math.ceil(boxes))} 箱`, primary: true },
        { label: '理论箱数', value: `${num(area / box, 2)} 箱` },
        { label: '建议多备', value: `${num(Math.ceil(boxes) - Math.ceil(area / box), 0)} 箱` },
        { label: '剩余面积', value: `${num(Math.ceil(boxes) * box - area, 2)} m²` },
      ];
    },
  },

  cljs: {
    intro: '窗帘用量 = 窗宽 × 褶皱比 ÷ 布料幅宽 × 高度（米）。',
    fields: [
      { key: 'w', label: '窗户宽度', type: 'number', unit: 'm', required: true },
      { key: 'h', label: '窗户高度', type: 'number', unit: 'm', required: true },
      { key: 'fold', label: '褶皱比', type: 'number', unit: '倍', default: '2', required: true },
      { key: 'width', label: '布料幅宽', type: 'number', unit: 'm', default: '1.5', required: true },
    ],
    calc: (v) => {
      const w = Number(v.w), h = Number(v.h), fold = Number(v.fold), width = Number(v.width);
      const cloth = (w * fold) / width * h;
      return [
        { label: '布料用量', value: `约 ${num(cloth, 2)} 米`, primary: true },
        { label: '按幅宽折合', value: `${num((w * fold) / width, 2)} 幅 × ${num(h, 2)} m` },
        { label: '建议加量', value: `再加 10% 缩水余量 → 约 ${num(cloth * 1.1, 2)} 米` },
        { label: '窗幔（对开）用量', value: `约 ${num(cloth * 1.6, 2)} 米` },
      ];
    },
  },

  bizhi: {
    intro: '壁纸用量 = 墙周长 × 层高 ÷ 单卷面积 × (1 + 损耗)。',
    fields: [
      { key: 'perim', label: '房间周长', type: 'number', unit: 'm', required: true },
      { key: 'h', label: '层高', type: 'number', unit: 'm', required: true },
      { key: 'roll', label: '单卷面积', type: 'number', unit: 'm²/卷', default: '5.2', required: true },
      { key: 'loss', label: '损耗率', type: 'number', unit: '%', default: '10' },
    ],
    calc: (v) => {
      const p = Number(v.perim), h = Number(v.h), roll = Number(v.roll);
      const area = p * h;
      const need = (area / roll) * (1 + Number(v.loss) / 100);
      return [
        { label: '需要卷数', value: `${num(Math.ceil(need))} 卷`, primary: true },
        { label: '墙面总面积', value: `${num(area, 2)} m²` },
        { label: '理论卷数', value: `${num(area / roll, 2)} 卷` },
        { label: '提示', value: '门窗面积需从墙面扣除时，可用实际墙面积替换' },
      ];
    },
  },
};
