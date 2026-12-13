import type { CalcConfig } from './calc/types';
import { unitConverters, temperatureConverter } from './calc/units';
import { healthCalculators } from './calc/health';
import { lifeCalculators } from './calc/life';
import { financeCalculators } from './calc/finance';
import { materialCalculators } from './calc/material';
import { miscCalculators } from './calc/misc';

export type { CalcConfig, CalcField, CalcResultRow } from './calc/types';

/**
 * 计算器引擎配置表：把「公式型」工具映射到 CalcTool。
 * 覆盖单位换算、健康体测、财务税费、日期命理、装修用量、风险度量六类。
 */
export const calcMap: Record<string, CalcConfig> = {
  ...unitConverters,
  wendu: temperatureConverter,
  ...healthCalculators,
  ...lifeCalculators,
  ...financeCalculators,
  ...materialCalculators,
  ...miscCalculators,
  /** 硬盘整数分区计算器 */
  ypfqjs: {
    intro: '按整数分区把硬盘容量平均切开，避免最后一块分区容量不足。',
    fields: [
      { key: 'total', label: '硬盘总容量', type: 'number', unit: 'GB', required: true },
      { key: 'size', label: '每个分区容量', type: 'number', unit: 'GB', required: true },
    ],
    calc: (v) => {
      const total = Number(v.total), size = Number(v.size);
      if (!total || !size) throw new Error('请填写容量');
      const count = Math.floor(total / size);
      const used = count * size;
      const left = total - used;
      return [
        { label: '可分区数量', value: `${count} 个`, primary: true },
        { label: '已分配容量', value: `${used} GB` },
        { label: '剩余空间', value: `${left} GB` },
        { label: '每分区容量', value: `${size} GB` },
      ];
    },
  },
};

export function getCalcConfig(slug: string): CalcConfig | undefined {
  return calcMap[slug];
}
