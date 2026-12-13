import type { CalcConfig } from './types';

/** 数字格式化：避免科学计数法与多余小数 */
export function num(x: number, digits = 6): string {
  if (!isFinite(x)) return '∞';
  if (x === 0) return '0';
  const abs = Math.abs(x);
  if (abs >= 1e12 || abs < 1e-6) return x.toExponential(4);
  const r = Math.round(x * 10 ** digits) / 10 ** digits;
  return String(r);
}

interface U {
  name: string;
  factor: number;
}

/** 生成通用单位换算器 */
export function converter(units: U[], defFrom = 0, defTo = 1): CalcConfig {
  const opts = units.map((u) => ({ label: u.name, value: u.name }));
  return {
    fields: [
      { key: 'v', label: '数值', type: 'number', required: true },
      { key: 'from', label: '源单位', type: 'select', options: opts, default: units[defFrom]?.name },
      { key: 'to', label: '目标单位', type: 'select', options: opts, default: units[defTo]?.name },
    ],
    calc: (v) => {
      const n = Number(v.v);
      if (!isFinite(n)) throw new Error('请输入有效数字');
      const f = units.find((u) => u.name === v.from);
      const t = units.find((u) => u.name === v.to);
      if (!f || !t) throw new Error('请选择单位');
      const res = (n * f.factor) / t.factor;
      return [
        { label: `${num(n)} ${f.name}`, value: `${num(res)} ${t.name}`, primary: true },
        { label: '换算说明', value: `1 ${f.name} = ${num(f.factor / t.factor)} ${t.name}` },
      ];
    },
  };
}

export const unitConverters: Record<string, CalcConfig> = {
  mianji: converter([
    { name: '平方米', factor: 1 },
    { name: '平方厘米', factor: 1e-4 },
    { name: '平方毫米', factor: 1e-6 },
    { name: '平方千米', factor: 1e6 },
    { name: '公顷', factor: 1e4 },
    { name: '亩', factor: 2000 / 3 },
    { name: '平方英尺', factor: 0.09290304 },
    { name: '平方英寸', factor: 0.00064516 },
    { name: '平方码', factor: 0.83612736 },
    { name: '英亩', factor: 4046.8564224 },
  ]),
  changdu: converter([
    { name: '米', factor: 1 },
    { name: '千米', factor: 1000 },
    { name: '厘米', factor: 0.01 },
    { name: '毫米', factor: 0.001 },
    { name: '微米', factor: 1e-6 },
    { name: '纳米', factor: 1e-9 },
    { name: '英里', factor: 1609.344 },
    { name: '码', factor: 0.9144 },
    { name: '英尺', factor: 0.3048 },
    { name: '英寸', factor: 0.0254 },
    { name: '海里', factor: 1852 },
    { name: '市里', factor: 500 },
    { name: '市丈', factor: 10 / 3 },
    { name: '市尺', factor: 1 / 3 },
    { name: '市寸', factor: 1 / 30 },
  ]),
  tiji: converter([
    { name: '立方米', factor: 1 },
    { name: '立方厘米', factor: 1e-6 },
    { name: '升', factor: 0.001 },
    { name: '毫升', factor: 1e-6 },
    { name: '立方英尺', factor: 0.028316846592 },
    { name: '立方英寸', factor: 0.000016387064 },
    { name: '加仑(美)', factor: 0.003785411784 },
    { name: '加仑(英)', factor: 0.00454609 },
    { name: '品脱(美)', factor: 0.000473176473 },
    { name: '液量盎司(美)', factor: 0.0000295735295625 },
    { name: '桶(美)', factor: 0.158987294928 },
  ]),
  zhiliang: converter([
    { name: '千克', factor: 1 },
    { name: '克', factor: 0.001 },
    { name: '毫克', factor: 1e-6 },
    { name: '吨', factor: 1000 },
    { name: '斤', factor: 0.5 },
    { name: '两', factor: 0.05 },
    { name: '钱', factor: 0.005 },
    { name: '石', factor: 5 },
    { name: '磅', factor: 0.45359237 },
    { name: '盎司', factor: 0.028349523125 },
  ]),
  shijian: converter([
    { name: '秒', factor: 1 },
    { name: '毫秒', factor: 0.001 },
    { name: '微秒', factor: 1e-6 },
    { name: '分钟', factor: 60 },
    { name: '小时', factor: 3600 },
    { name: '天', factor: 86400 },
    { name: '周', factor: 604800 },
    { name: '月(30天)', factor: 2592000 },
    { name: '年(365天)', factor: 31536000 },
  ]),
  sudu: converter([
    { name: '米/秒', factor: 1 },
    { name: '千米/小时', factor: 1000 / 3600 },
    { name: '英里/小时', factor: 1609.344 / 3600 },
    { name: '英尺/秒', factor: 0.3048 },
    { name: '节(海里/时)', factor: 1852 / 3600 },
    { name: '马赫', factor: 340.29 },
  ]),
  shujuchucun: converter([
    { name: '比特', factor: 0.125 },
    { name: '字节', factor: 1 },
    { name: 'KB(1024)', factor: 1024 },
    { name: 'MB(1024)', factor: 1048576 },
    { name: 'GB(1024)', factor: 1073741824 },
    { name: 'TB(1024)', factor: 1099511627776 },
    { name: 'KB(1000)', factor: 1000 },
    { name: 'MB(1000)', factor: 1e6 },
    { name: 'GB(1000)', factor: 1e9 },
    { name: 'TB(1000)', factor: 1e12 },
  ]),
  yali: converter([
    { name: '帕斯卡(Pa)', factor: 1 },
    { name: '千帕(kPa)', factor: 1000 },
    { name: '兆帕(MPa)', factor: 1e6 },
    { name: '巴(bar)', factor: 100000 },
    { name: '毫巴(mbar)', factor: 100 },
    { name: '标准大气压', factor: 101325 },
    { name: 'psi', factor: 6894.757293168 },
    { name: '毫米汞柱(mmHg)', factor: 133.322387415 },
    { name: '千克力每平方厘米', factor: 98066.5 },
    { name: '英寸水柱', factor: 248.843004 },
  ]),
  gonglv: converter([
    { name: '瓦(W)', factor: 1 },
    { name: '千瓦(kW)', factor: 1000 },
    { name: '兆瓦(MW)', factor: 1e6 },
    { name: '马力(PS)', factor: 735.49875 },
    { name: '英制马力(HP)', factor: 745.699872 },
    { name: '千卡/小时', factor: 4184 / 3600 },
    { name: 'BTU/小时', factor: 0.29307107 },
  ]),
  reliang: converter([
    { name: '焦耳(J)', factor: 1 },
    { name: '千焦(kJ)', factor: 1000 },
    { name: '兆焦(MJ)', factor: 1e6 },
    { name: '卡(cal)', factor: 4.184 },
    { name: '千卡(kcal)', factor: 4184 },
    { name: '瓦时(Wh)', factor: 3600 },
    { name: '千瓦时(kWh)', factor: 3.6e6 },
    { name: '电子伏特(eV)', factor: 1.602176634e-19 },
    { name: '英热单位(BTU)', factor: 1055.05585262 },
  ]),
  jiaodu: converter([
    { name: '度(°)', factor: 1 },
    { name: '弧度(rad)', factor: 57.29577951308232 },
    { name: '百分度(gon)', factor: 0.9 },
    { name: '弧分(′)', factor: 1 / 60 },
    { name: '弧秒(″)', factor: 1 / 3600 },
    { name: '圈', factor: 360 },
    { name: '密位(mil)', factor: 0.05625 },
  ]),
  li: converter([
    { name: '牛顿(N)', factor: 1 },
    { name: '千牛(kN)', factor: 1000 },
    { name: '达因(dyn)', factor: 1e-5 },
    { name: '磅力(lbf)', factor: 4.4482216152605 },
    { name: '千克力(kgf)', factor: 9.80665 },
    { name: '吨力(tf)', factor: 9806.65 },
  ]),
  midu: converter([
    { name: '千克/立方米', factor: 1 },
    { name: '克/立方厘米', factor: 1000 },
    { name: '千克/升', factor: 1000 },
    { name: '克/毫升', factor: 1000 },
    { name: '磅/立方英寸', factor: 27679.9047102 },
    { name: '磅/加仑(美)', factor: 1198.423227 },
    { name: '盎司/加仑(美)', factor: 783.769366 },
  ]),
};

/** 温度换算（非线性，单独处理） */
export const temperatureConverter: CalcConfig = {
  intro: '支持摄氏、华氏、开尔文、华氏温标（Rankine）之间互转。',
  fields: [
    { key: 'v', label: '数值', type: 'number', required: true },
    {
      key: 'from', label: '源温标', type: 'select', default: '摄氏度',
      options: [
        { label: '摄氏度 (℃)', value: '摄氏度' },
        { label: '华氏度 (℉)', value: '华氏度' },
        { label: '开尔文 (K)', value: '开尔文' },
        { label: '兰氏度 (°R)', value: '兰氏度' },
      ],
    },
    {
      key: 'to', label: '目标温标', type: 'select', default: '华氏度',
      options: [
        { label: '摄氏度 (℃)', value: '摄氏度' },
        { label: '华氏度 (℉)', value: '华氏度' },
        { label: '开尔文 (K)', value: '开尔文' },
        { label: '兰氏度 (°R)', value: '兰氏度' },
      ],
    },
  ],
  calc: (v) => {
    const n = Number(v.v);
    if (!isFinite(n)) throw new Error('请输入有效数值');
    let c: number;
    switch (v.from) {
      case '华氏度': c = (n - 32) / 1.8; break;
      case '开尔文': c = n - 273.15; break;
      case '兰氏度': c = (n - 491.67) / 1.8; break;
      default: c = n;
    }
    const out: Record<string, number> = {
      摄氏度: c,
      华氏度: c * 1.8 + 32,
      开尔文: c + 273.15,
      兰氏度: (c + 273.15) * 1.8,
    };
    return [
      { label: `${num(n)} ${v.from}`, value: `${num(out[v.to])} ${v.to}`, primary: true },
      { label: '摄氏度', value: `${num(out['摄氏度'])} ℃` },
      { label: '华氏度', value: `${num(out['华氏度'])} ℉` },
      { label: '开尔文', value: `${num(out['开尔文'])} K` },
    ];
  },
};
