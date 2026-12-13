/** 计算器引擎的类型定义 */

export interface CalcField {
  key: string;
  label: string;
  /** number=数字输入, select=下拉, date=日期, text=文本 */
  type: 'number' | 'select' | 'date' | 'text';
  /** 数字输入的后缀单位 */
  unit?: string;
  options?: { label: string; value: string }[];
  default?: string;
  min?: number;
  max?: number;
  step?: number | string;
  /** 是否必填 */
  required?: boolean;
  /** 输入框占位提示 */
  placeholder?: string;
}

export interface CalcResultRow {
  label: string;
  value: string;
  /** 强调显示（主结果） */
  primary?: boolean;
}

export interface CalcConfig {
  /** 顶部提示 */
  intro?: string;
  fields: CalcField[];
  /** 字段默认值 */
  defaults?: Record<string, string>;
  calc: (v: Record<string, string>) => CalcResultRow[] | CalcResultRow[] | string;
  /** 结果下方的说明 */
  note?: string;
}
