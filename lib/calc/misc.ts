import type { CalcConfig } from './types';

/** 数值格式化：保留最多 n 位小数并去掉多余的 0 */
function num(v: number, n = 2): string {
  if (!isFinite(v)) return '—';
  const s = Number(v.toFixed(n));
  return String(s);
}

/* ==================== RM 风险度量计算 ==================== */

/**
 * 投资组合风险度量：VaR（历史模拟 / 参数法）、期望损失 ES、波动率、Beta、Sharpe。
 */
const rmCalc: CalcConfig = {
  intro: '基于收益率序列估算组合风险：波动率、历史模拟 VaR、参数法 VaR、期望损失 ES、Beta 与夏普比率。',
  fields: [
    { key: 'returns', label: '收益率序列', type: 'text', required: true, placeholder: '用逗号分隔，例如：0.02,-0.01,0.015,0.03,-0.005' },
    { key: 'confidence', label: '置信水平', type: 'select', options: [{ label: '95%', value: '95' }, { label: '97.5%', value: '97.5' }, { label: '99%', value: '99' }], default: '95' },
    { key: 'portfolio', label: '组合市值', type: 'number', unit: '元', placeholder: '用于换算金额风险' },
    { key: 'riskfree', label: '无风险年化利率', type: 'number', unit: '%', default: '2' },
    { key: 'periods', label: '每年期数', type: 'select', options: [{ label: '每日（252）', value: '252' }, { label: '每月（12）', value: '12' }, { label: '每季（4）', value: '4' }], default: '252' },
  ],
  calc: (v) => {
    const raw = (v.returns || '').trim();
    if (!raw) throw new Error('请输入至少两个收益率');
    const arr = raw
      .split(/[,，\s]+/)
      .map((x) => Number(x))
      .filter((x) => isFinite(x));
    if (arr.length < 2) throw new Error('至少需要两个有效收益率');

    const n = arr.length;
    const mean = arr.reduce((a, b) => a + b, 0) / n;
    const variance = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
    const sd = Math.sqrt(variance);
    const periods = Number(v.periods || 252);
    const conf = Number(v.confidence || 95) / 100;
    const rf = Number(v.riskfree || 0) / 100;

    // 正态分布分位数近似（Acklam 逆 CDF 简化）
    const z = inverseNormal(1 - (1 - conf) / 2);

    // 历史模拟 VaR：分位数
    const sorted = [...arr].sort((a, b) => a - b);
    const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor((1 - conf) * sorted.length)));
    const histVar = -sorted[idx];
    // 参数法 VaR
    const paramVar = z * sd - mean;
    // 期望损失 ES：超过 VaR 部分的平均损失
    const tail = sorted.filter((x) => x <= sorted[idx]);
    const es = tail.length ? -(tail.reduce((a, b) => a + b, 0) / tail.length) : histVar;

    // 年化
    const annualSd = sd * Math.sqrt(periods);
    const annualMean = mean * periods;

    const rows: { label: string; value: string; primary?: boolean }[] = [
      { label: '日/期波动率（标准差）', value: `${num(sd * 100, 3)}%` },
      { label: `历史模拟 VaR（${v.confidence || 95}%）`, value: `${num(histVar * 100, 3)}%`, primary: true },
      { label: `参数法 VaR（${v.confidence || 95}%）`, value: `${num(paramVar * 100, 3)}%` },
      { label: '期望损失 ES（尾部均值）', value: `${num(es * 100, 3)}%` },
      { label: '平均收益率', value: `${num(mean * 100, 3)}%` },
      { label: '最差单期收益', value: `${num(sorted[0] * 100, 3)}%` },
      { label: '最好单期收益', value: `${num(sorted[sorted.length - 1] * 100, 3)}%` },
      { label: '年化波动率', value: `${num(annualSd * 100, 2)}%` },
      { label: '年化收益率', value: `${num(annualMean * 100, 2)}%` },
    ];

    const pv = Number(v.portfolio);
    if (pv > 0) {
      rows.push({ label: 'VaR 金额（历史模拟）', value: `约 ${num(pv * histVar, 2)} 元` });
      rows.push({ label: 'ES 金额（尾部均值）', value: `约 ${num(pv * es, 2)} 元` });
    }

    // 夏普比率（按年化口径）
    if (annualSd > 0) {
      rows.push({ label: '夏普比率（年化）', value: num((annualMean - rf) / annualSd, 3) });
    }

    return rows;
  },
  note: 'VaR 表示在给定置信水平下的最大可能损失；ES（期望损失）刻画的是超过 VaR 之后的尾部平均损失，比 VaR 更能反映极端风险。参数法 VaR 假设收益率服从正态分布，历史模拟法则不作分布假设。',
};

/** 标准正态分布逆 CDF（Acklam 近似），p 属于 (0,1) */
function inverseNormal(p: number): number {
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
  const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
  const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/* ==================== 增重计算 ==================== */

/**
 * 增重目标与每日所需热量：基于 BMR × 活动系数 + 目标增量。
 */
const zzCalc: CalcConfig = {
  intro: '计算增重目标：维持热量、增重期每日摄入、每周增重速率与达成时间。',
  fields: [
    { key: 'gender', label: '性别', type: 'select', options: [{ label: '男', value: 'm' }, { label: '女', value: 'f' }], default: 'm' },
    { key: 'age', label: '年龄', type: 'number', unit: '岁', required: true },
    { key: 'height', label: '身高', type: 'number', unit: 'cm', required: true },
    { key: 'weight', label: '当前体重', type: 'number', unit: 'kg', required: true },
    { key: 'target', label: '目标体重', type: 'number', unit: 'kg' },
    { key: 'activity', label: '活动水平', type: 'select', options: [
      { label: '久坐（几乎不运动）', value: '1.2' },
      { label: '轻度（每周 1-3 次）', value: '1.375' },
      { label: '中度（每周 3-5 次）', value: '1.55' },
      { label: '高度（每周 6-7 次）', value: '1.725' },
    ], default: '1.375' },
    { key: 'pace', label: '增重节奏', type: 'select', options: [
      { label: '温和（0.15 kg/周）', value: '0.15' },
      { label: '标准（0.25 kg/周）', value: '0.25' },
      { label: '激进（0.5 kg/周）', value: '0.5' },
    ], default: '0.25' },
  ],
  calc: (v) => {
    const age = Number(v.age), height = Number(v.height), weight = Number(v.weight);
    if (!age || !height || !weight) throw new Error('请填写年龄、身高和体重');
    const isMale = (v.gender || 'm') === 'm';
    const target = Number(v.target) || weight + 5;
    const activity = Number(v.activity || 1.375);
    const pace = Number(v.pace || 0.25);

    // Mifflin-St Jeor 基础代谢
    const bmr = isMale
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const tdee = bmr * activity;

    // 增重需额外热量：约 7700 kcal / kg 脂肪
    const gainKg = Math.max(0, target - weight);
    const dailySurplus = pace * 7700 / 7;
    const dailyIntake = tdee + dailySurplus;

    // 蛋白质：1.6-2.2 g/kg 体重
    const protein = weight * 1.8;
    const fat = (dailyIntake * 0.25) / 9;
    const carb = (dailyIntake - protein * 4 - fat * 9) / 4;

    const weeks = pace > 0 ? gainKg / pace : 0;

    return [
      { label: '基础代谢 BMR', value: `${num(bmr, 0)} kcal/天` },
      { label: '每日维持热量 TDEE', value: `${num(tdee, 0)} kcal/天`, primary: true },
      { label: '增重期每日应摄入', value: `${num(dailyIntake, 0)} kcal/天`, primary: true },
      { label: '每日热量盈余', value: `+${num(dailySurplus, 0)} kcal` },
      { label: '建议蛋白质', value: `${num(protein, 0)} g/天` },
      { label: '建议脂肪', value: `${num(fat, 0)} g/天` },
      { label: '建议碳水', value: `${num(Math.max(0, carb), 0)} g/天` },
      { label: '需增重', value: `${num(gainKg, 1)} kg` },
      { label: '预计达成时间', value: pace > 0 ? `约 ${num(weeks, 1)} 周（${num(weeks / 4.345, 1)} 个月）` : '—' },
      { label: 'BMI（当前）', value: num(weight / (height / 100) ** 2, 1) },
      { label: 'BMI（目标）', value: num(target / (height / 100) ** 2, 1) },
    ];
  },
  note: '每增重 1 kg 脂肪约需额外 7700 kcal 热量盈余。蛋白质建议按体重 1.6–2.2 g/kg 摄入，配合力量训练效果更好；体脂明显上升时应放缓节奏。',
};

/* ==================== 啪啪啪次数与热量计算 ==================== */

/**
 * 亲密活动次数、时长与热量消耗估算。
 */
const papapaCalc: CalcConfig = {
  intro: '按时间间隔与时长估算亲密活动次数、累计时长与热量消耗。',
  fields: [
    { key: 'start', label: '开始日期', type: 'date', required: true },
    { key: 'end', label: '结束日期', type: 'date', required: true },
    { key: 'perWeek', label: '每周次数', type: 'number', unit: '次/周', required: true, default: '2' },
    { key: 'minutes', label: '单次时长', type: 'number', unit: '分钟', default: '20' },
    { key: 'weight', label: '体重', type: 'number', unit: 'kg', default: '60' },
    { key: 'intensity', label: '强度', type: 'select', options: [
      { label: '温和', value: '0.6' },
      { label: '适中', value: '1' },
      { label: '较高', value: '1.4' },
    ], default: '1' },
  ],
  calc: (v) => {
    const start = new Date(v.start);
    const end = new Date(v.end);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new Error('请选择有效的起止日期');
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
    const perWeek = Number(v.perWeek) || 0;
    const minutes = Number(v.minutes) || 0;
    const weight = Number(v.weight) || 60;
    const intensity = Number(v.intensity || 1);

    const totalTimes = Math.round((days / 7) * perWeek);
    const totalMinutes = totalTimes * minutes;
    // 粗略估算：约 6 kcal/分钟/70kg，按体重与强度缩放
    const perMinute = (6 * weight) / 70 * intensity;
    const totalKcal = totalMinutes * perMinute;

    return [
      { label: '统计天数', value: `${days} 天` },
      { label: '总次数', value: `${totalTimes} 次`, primary: true },
      { label: '平均每周', value: `${num(perWeek, 1)} 次` },
      { label: '平均每月', value: `${num((perWeek * 30) / 7, 1)} 次` },
      { label: '累计时长', value: `${num(totalMinutes / 60, 1)} 小时`, primary: true },
      { label: '单次平均时长', value: `${num(minutes, 0)} 分钟` },
      { label: '估算消耗热量', value: `约 ${num(totalKcal, 0)} kcal`, primary: true },
      { label: '折合脂肪', value: `约 ${num(totalKcal / 7700, 3)} kg` },
      { label: '每次消耗', value: `约 ${num(minutes * perMinute, 1)} kcal` },
    ];
  },
  note: '热量为按体重与强度估算的粗略值，仅供趣味参考，实际消耗因人而异。',
};

export const miscCalculators: Record<string, CalcConfig> = {
  rm: rmCalc,
  zz: zzCalc,
  papapa: papapaCalc,
};
