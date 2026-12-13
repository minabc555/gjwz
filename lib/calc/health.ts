import type { CalcConfig, CalcField } from './types';
import { num } from './units';

const GENDER: CalcField = {
  key: 'gender', label: '性别', type: 'select', default: '男',
  options: [{ label: '男', value: '男' }, { label: '女', value: '女' }],
};
const AGE: CalcField = { key: 'age', label: '年龄', type: 'number', unit: '岁', required: true };
const HEIGHT: CalcField = { key: 'height', label: '身高', type: 'number', unit: 'cm', required: true };
const WEIGHT: CalcField = { key: 'weight', label: '体重', type: 'number', unit: 'kg', required: true };

const ACT: CalcField = {
  key: 'activity', label: '活动量', type: 'select', default: '1.375',
  options: [
    { label: '久坐（几乎不运动）', value: '1.2' },
    { label: '轻度（每周1-3次）', value: '1.375' },
    { label: '中度（每周3-5次）', value: '1.55' },
    { label: '高强度（每周6-7次）', value: '1.725' },
    { label: '体力劳动/运动员', value: '1.9' },
  ],
};

function bmiOf(h: number, w: number) {
  const m = h / 100;
  return m > 0 ? w / (m * m) : NaN;
}

function bmiLevel(b: number) {
  if (b < 18.5) return '偏瘦';
  if (b < 24) return '正常';
  if (b < 28) return '超重';
  return '肥胖';
}

/** 简化体脂率（BMI 法） */
function bodyFat(gender: string, age: number, h: number, w: number) {
  const b = bmiOf(h, w);
  const base = 1.2 * b + 0.23 * age - 10.8 * (gender === '男' ? 1 : 0) - 5.4;
  return base;
}

export const healthCalculators: Record<string, CalcConfig> = {
  bmi: {
    intro: '身体质量指数 = 体重(kg) ÷ 身高(m)²，中国成人标准：<18.5 偏瘦，18.5-23.9 正常，24-27.9 超重，≥28 肥胖。',
    fields: [HEIGHT, WEIGHT],
    calc: (v) => {
      const b = bmiOf(Number(v.height), Number(v.weight));
      if (!isFinite(b)) throw new Error('请填写正确的身高体重');
      return [
        { label: 'BMI', value: num(b, 2), primary: true },
        { label: '体型判定', value: bmiLevel(b) },
        { label: '正常体重范围', value: `${num(bmiRange(Number(v.height))[0], 1)} ~ ${num(bmiRange(Number(v.height))[1], 1)} kg` },
      ];
    },
  },

  bztz: {
    intro: '按中国成人 BMI 健康区间（18.5 ~ 23.9）反推标准体重范围。',
    fields: [GENDER, HEIGHT],
    calc: (v) => {
      const [lo, hi] = bmiRange(Number(v.height));
      const mid = (lo + hi) / 2;
      return [
        { label: '标准体重范围', value: `${num(lo, 1)} ~ ${num(hi, 1)} kg`, primary: true },
        { label: '标准体重中值', value: `${num(mid, 1)} kg` },
        { label: '常用经验公式', value: v.gender === '男' ? `身高 - 105 = ${num(Number(v.height) - 105, 1)} kg` : `身高 - 102 = ${num(Number(v.height) - 102, 1)} kg` },
      ];
    },
  },

  jichudaixie: {
    intro: 'Mifflin-St Jeor 公式（目前公认最准确的 BMR 估算方式之一）。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT],
    calc: (v) => {
      const bmr = mifflin(v.gender, Number(v.age), Number(v.height), Number(v.weight));
      return [
        { label: '基础代谢（BMR）', value: `${num(bmr)} kcal/天`, primary: true },
        { label: '折合每小时', value: `${num(bmr / 24)} kcal` },
      ];
    },
  },

  kaluli: {
    intro: '每日总消耗 TDEE = 基础代谢 × 活动系数，可用于估算减脂热量缺口。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT, ACT],
    calc: (v) => {
      const bmr = mifflin(v.gender, Number(v.age), Number(v.height), Number(v.weight));
      const tdee = bmr * Number(v.activity);
      return [
        { label: '每日总消耗 TDEE', value: `${num(tdee)} kcal`, primary: true },
        { label: '基础代谢 BMR', value: `${num(bmr)} kcal` },
        { label: '温和减脂建议', value: `${num(tdee - 500)} kcal/天（每周约减 0.5kg）` },
        { label: '增重建议', value: `${num(tdee + 300)} kcal/天` },
      ];
    },
  },

  rzxl: {
    intro: '燃脂心率区间 = 最大心率(220-年龄) 的 60% ~ 70%。',
    fields: [AGE],
    calc: (v) => {
      const max = 220 - Number(v.age);
      return [
        { label: '最大心率', value: `${max} 次/分`, primary: true },
        { label: '燃脂心率区间', value: `${Math.round(max * 0.6)} ~ ${Math.round(max * 0.7)} 次/分` },
      ];
    },
  },

  zjrzxl: {
    intro: '最佳燃脂心率：在最大心率的 60%~70% 区间运动，脂肪供能效率较高。',
    fields: [AGE],
    calc: (v) => {
      const max = 220 - Number(v.age);
      return [
        { label: '最佳燃脂心率', value: `${Math.round(max * 0.65)} 次/分`, primary: true },
        { label: '推荐区间', value: `${Math.round(max * 0.6)} ~ ${Math.round(max * 0.7)} 次/分` },
        { label: '最大心率', value: `${max} 次/分` },
      ];
    },
  },

  xinlvjisuan: {
    intro: '运动心率区间参考（按最大心率 220-年龄 计算）。',
    fields: [AGE],
    calc: (v) => {
      const max = 220 - Number(v.age);
      const zone = (a: number, b: number, name: string) => ({ label: name, value: `${Math.round(max * a)} ~ ${Math.round(max * b)} 次/分` });
      return [
        { label: '最大心率', value: `${max} 次/分`, primary: true },
        zone(0.5, 0.6, '热身区(50-60%)'),
        zone(0.6, 0.7, '燃脂区(60-70%)'),
        zone(0.7, 0.8, '有氧耐力区(70-80%)'),
        zone(0.8, 0.9, '无氧乳酸阈(80-90%)'),
        zone(0.9, 1, '极限区(90-100%)'),
      ];
    },
  },

  tzljsq: {
    intro: '体脂率估算（简化 BMI 法）。围度法（美国海军）精度更高：输入腰围与臀围可获得更准确结果。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT, { key: 'waist', label: '腰围', type: 'number', unit: 'cm' }, { key: 'hip', label: '臀围（女性填写）', type: 'number', unit: 'cm' }],
    calc: (v) => {
      const g = v.gender;
      const a = Number(v.age);
      const h = Number(v.height);
      const w = Number(v.weight);
      const b = bmiOf(h, w);
      const waist = Number(v.waist);
      const hip = Number(v.hip);
      let rate: number;
      let method: string;
      if (waist > 0 && (g === '男' || hip > 0)) {
        const whr = g === '男' ? waist / Math.max(w, 1) : waist / hip;
        rate = g === '男'
          ? 495 / (1.0324 - 0.19077 * Math.log10(waist) + 0.15456 * Math.log10(w)) - 450
          : 495 / (1.29579 - 0.35004 * Math.log10(waist + hip) + 0.22100 * Math.log10(h)) - 450;
        method = `美国海军围度法（腰臀比 ${num(whr, 3)}）`;
        rate = isFinite(rate) ? rate : bodyFat(g, a, h, w);
      } else {
        rate = bodyFat(g, a, h, w);
        method = '简化 BMI 法';
      }
      const level = rate < 18 ? '偏低' : rate < 25 ? '正常（男性）' : rate < 30 ? '正常（女性）' : '偏高';
      return [
        { label: '体脂率估算', value: `${num(rate, 1)} %`, primary: true },
        { label: '判定', value: level },
        { label: '计算方法', value: method },
        { label: '脂肪重量', value: `${num((w * rate) / 100, 1)} kg` },
        { label: '去脂体重', value: `${num(w - (w * rate) / 100, 1)} kg` },
      ];
    },
  },

  zxfp: {
    intro: '中心性肥胖：腰围/身高 ≥ 0.5 或亚洲标准腰围超标，代谢风险明显升高。',
    fields: [GENDER, HEIGHT, { key: 'waist', label: '腰围', type: 'number', unit: 'cm', required: true }],
    calc: (v) => {
      const h = Number(v.height);
      const waist = Number(v.waist);
      const whtr = waist / h;
      const limit = v.gender === '男' ? 90 : 85;
      const risk = waist >= limit || whtr >= 0.5 ? '中心性肥胖（高风险）' : '正常';
      return [
        { label: '腰高比 WHtR', value: num(whtr, 3), primary: true },
        { label: '判定', value: risk },
        { label: `亚洲标准腰围上限（${v.gender}）`, value: `${limit} cm` },
        { label: '建议', value: risk.startsWith('中心性') ? '建议减重并做血压、血糖、血脂检查' : '保持当前腰围' },
      ];
    },
  },

  ytb: {
    intro: '腰臀比 = 腰围 ÷ 臀围。中国标准：男性 >0.90、女性 >0.85 提示腹型肥胖。',
    fields: [GENDER, { key: 'waist', label: '腰围', type: 'number', unit: 'cm', required: true }, { key: 'hip', label: '臀围', type: 'number', unit: 'cm', required: true }],
    calc: (v) => {
      const r = Number(v.waist) / Number(v.hip);
      const lim = v.gender === '男' ? 0.9 : 0.85;
      return [
        { label: '腰臀比', value: num(r, 3), primary: true },
        { label: '判定', value: r > lim ? '腹型肥胖（偏高）' : r > lim - 0.05 ? '临界值' : '正常' },
        { label: '参考上限', value: `${lim}` },
      ];
    },
  },

  WHtR: {
    intro: '腰高比 WHtR = 腰围 ÷ 身高，WHO 认为 <0.5 为健康，数值越大代谢风险越高。',
    fields: [HEIGHT, { key: 'waist', label: '腰围', type: 'number', unit: 'cm', required: true }],
    calc: (v) => {
      const r = Number(v.waist) / Number(v.height);
      return [
        { label: '腰高比', value: num(r, 3), primary: true },
        { label: '判定', value: r < 0.5 ? '健康（<0.5）' : r < 0.6 ? '偏高（0.5-0.6）' : '高风险（≥0.6）' },
        { label: '健康腰围上限', value: `${num(Number(v.height) * 0.5, 1)} cm` },
      ];
    },
  },

  maxweidu: {
    intro: '按身高体重估算的胸围、腰围、臀围参考上限（用于力量训练时的围度目标）。',
    fields: [GENDER, HEIGHT, WEIGHT],
    calc: (v) => {
      const h = Number(v.height);
      const w = Number(v.weight);
      const b = bmiOf(h, w);
      const chest = h * 0.5 * (v.gender === '男' ? 1 : 0.94) + (b > 24 ? 6 : 0);
      const waist = v.gender === '男' ? h * 0.42 : h * 0.36;
      const hip = v.gender === '男' ? h * 0.48 : h * 0.52;
      return [
        { label: '胸围参考上限', value: `${num(chest, 1)} cm`, primary: true },
        { label: '腰围参考', value: `${num(waist, 1)} cm` },
        { label: '臀围参考', value: `${num(hip, 1)} cm` },
        { label: '依据', value: `BMI ${num(b, 1)}、身高 ${num(h, 0)}cm` },
      ];
    },
  },

  bzsc: {
    intro: '按黄金比例（1:1.618）推算标准身体各部位比例。',
    fields: [GENDER, HEIGHT],
    calc: (v) => {
      const h = Number(v.height);
      const head = h / 7.5;
      return [
        { label: '头身比（理想 7.5 头身）', value: num(h / head, 2), primary: true },
        { label: '头长参考', value: `${num(head, 1)} cm` },
        { label: '腰线位置', value: `身高的 ${v.gender === '男' ? '约 78%' : '约 80%'} 处` },
        { label: '黄金分割点（自顶向下）', value: `${num(h * 0.618, 1)} cm` },
      ];
    },
  },

  nxtw: {
    intro: '女性腿围参考：基于身高与 BMI 的经验估算值，仅供参考。',
    fields: [HEIGHT, WEIGHT],
    calc: (v) => {
      const h = Number(v.height);
      const w = Number(v.weight);
      const b = bmiOf(h, w);
      const leg = h * 0.52 + (b - 22) * 0.35;
      return [
        { label: '腿围参考值', value: `${num(leg, 1)} cm`, primary: true },
        { label: '大腿围参考', value: `${num(leg * 1.28, 1)} cm` },
        { label: '小腿围参考', value: `${num(leg * 0.78, 1)} cm` },
      ];
    },
  },

  sanwei: {
    intro: '女性标准三围参考（按身高体重的经验比例估算）。',
    fields: [HEIGHT, WEIGHT],
    calc: (v) => {
      const h = Number(v.height);
      const w = Number(v.weight);
      const b = bmiOf(h, w);
      const chest = h * 0.72 + (b - 21) * 0.8;
      const waist = h * 0.42 + (b - 21) * 0.5;
      const hip = h * 0.56 + (b - 21) * 0.9;
      return [
        { label: '胸围', value: `${num(chest, 1)} cm`, primary: true },
        { label: '腰围', value: `${num(waist, 1)} cm` },
        { label: '臀围', value: `${num(hip, 1)} cm` },
        { label: '三围差', value: `${num(chest - hip, 1)} cm（差值越小曲线越明显）` },
      ];
    },
  },

  mvzs: {
    intro: '按身高给出的常见审美参考三围（仅作数据参考）。',
    fields: [HEIGHT],
    calc: (v) => {
      const h = Number(v.height);
      return [
        { label: '胸围参考', value: `${num(h * 0.72, 1)} cm`, primary: true },
        { label: '腰围参考', value: `${num(h * 0.42, 1)} cm` },
        { label: '臀围参考', value: `${num(h * 0.56, 1)} cm` },
        { label: '头身比', value: `${num(h / (h / 7.5), 1)} 头身` },
      ];
    },
  },

  meitizhong: {
    intro: '美体重 = 去脂体重 + 适量脂肪，用于健身期体重目标估算。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT],
    calc: (v) => {
      const b = bmiOf(Number(v.height), Number(v.weight));
      const fat = bodyFat(v.gender, Number(v.age), Number(v.height), Number(v.weight));
      const lbm = Number(v.weight) * (1 - fat / 100);
      return [
        { label: '去脂体重（肌肉为主）', value: `${num(lbm, 1)} kg`, primary: true },
        { label: '当前脂肪量', value: `${num((Number(v.weight) * fat) / 100, 1)} kg` },
        { label: '理想体脂率区间', value: v.gender === '男' ? '12% ~ 18%' : '18% ~ 25%' },
        { label: '达到理想体脂的体重', value: `${num(lbm / (v.gender === '男' ? 0.85 : 0.78), 1)} kg` },
        { label: 'BMI', value: num(b, 1) },
      ];
    },
  },

  ertongbiaozhun: {
    intro: '儿童标准体重参考：1-6 岁 = 年龄×2+8；7-12 岁 = (年龄×7-5)÷2（kg）。',
    fields: [AGE, HEIGHT],
    calc: (v) => {
      const a = Number(v.age);
      const ref = a <= 6 ? a * 2 + 8 : (a * 7 - 5) / 2;
      return [
        { label: '标准体重参考', value: `${num(ref, 1)} kg`, primary: true },
        { label: '身高对应体重', value: `约 ${num(Number(v.height) * 0.42 + 3, 1)} kg（仅供参考）` },
        { label: '提示', value: '儿童发育存在个体差异，建议参考儿童生长曲线的 percentile 区间' },
      ];
    },
  },

  mryy: {
    intro: '按体重与活动量估算每日蛋白质、脂肪、碳水三大营养素需求。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT, ACT],
    calc: (v) => {
      const bmr = mifflin(v.gender, Number(v.age), Number(v.height), Number(v.weight));
      const tdee = bmr * Number(v.activity);
      const protein = Number(v.weight) * 1.6;
      const fat = (tdee * 0.25) / 9;
      const carb = (tdee - protein * 4 - fat * 9) / 4;
      return [
        { label: '每日总热量', value: `${num(tdee)} kcal`, primary: true },
        { label: '蛋白质', value: `${num(protein, 1)} g/天（约 ${num((protein * 4) / tdee * 100, 0)}%）` },
        { label: '脂肪', value: `${num(fat, 1)} g/天（约 ${num((fat * 9) / tdee * 100, 0)}%）` },
        { label: '碳水化合物', value: `${num(carb, 1)} g/天（约 ${num((carb * 4) / tdee * 100, 0)}%）` },
      ];
    },
  },

  danbaizhi: {
    intro: '蛋白质需求估算：普通成人 1.0-1.2 g/kg；健身增肌 1.6-2.2 g/kg；减脂期 1.6-2.4 g/kg。',
    fields: [WEIGHT, { key: 'goal', label: '目标', type: 'select', default: '增肌', options: [{ label: '减脂', value: '减脂' }, { label: '维持', value: '维持' }, { label: '增肌', value: '增肌' }] }],
    calc: (v) => {
      const w = Number(v.weight);
      const range = v.goal === '减脂' ? [1.6, 2.4] : v.goal === '增肌' ? [1.6, 2.2] : [1.0, 1.2];
      return [
        { label: '每日蛋白质推荐量', value: `${num(w * range[0], 0)} ~ ${num(w * range[1], 0)} g`, primary: true },
        { label: '折合每餐（3餐）', value: `约 ${num((w * range[0]) / 3, 0)} ~ ${num((w * range[1]) / 3, 0)} g` },
        { label: '等价食物参考', value: `约 ${num((w * range[0]) / 0.125, 0)} g 瘦牛肉 / ${num((w * range[0]) / 0.065, 0)} g 鸡胸肉` },
      ];
    },
  },

  bushui: {
    intro: '每日饮水推荐：体重 × 35ml，加上运动补偿（每运动 30 分钟约补 500ml）。',
    fields: [WEIGHT, { key: 'exercise', label: '每日运动时长', type: 'number', unit: '分钟', default: '0' }],
    calc: (v) => {
      const base = Number(v.weight) * 35;
      const extra = (Number(v.exercise) / 30) * 500;
      const total = base + extra;
      return [
        { label: '每日推荐饮水量', value: `${num(total / 1000, 2)} L`, primary: true },
        { label: '基础需求量', value: `${num(base / 1000, 2)} L` },
        { label: '运动补偿', value: `${num(extra / 1000, 2)} L` },
        { label: '折合杯数（250ml）', value: `约 ${num(total / 250, 0)} 杯` },
      ];
    },
  },

  nri: {
    intro: '营养危险指数 NRI = 1.5195 − 0.9876·log10(TC) − 0.0137·log10(HDL) − 0.7766·log10(LDL) + 0.5371·log10(TG)。',
    fields: [
      { key: 'tc', label: '总胆固醇 TC', type: 'number', unit: 'mmol/L', required: true },
      { key: 'hdl', label: '高密度脂蛋白 HDL', type: 'number', unit: 'mmol/L', required: true },
      { key: 'ldl', label: '低密度脂蛋白 LDL', type: 'number', unit: 'mmol/L', required: true },
      { key: 'tg', label: '甘油三酯 TG', type: 'number', unit: 'mmol/L', required: true },
    ],
    calc: (v) => {
      const tc = Number(v.tc), hdl = Number(v.hdl), ldl = Number(v.ldl), tg = Number(v.tg);
      if ([tc, hdl, ldl, tg].some((x) => !isFinite(x) || x <= 0)) throw new Error('请填写有效的化验数值');
      const nri = 1.5195 - 0.9876 * Math.log10(tc) - 0.0137 * Math.log10(hdl) - 0.7766 * Math.log10(ldl) + 0.5371 * Math.log10(tg);
      return [
        { label: 'NRI 营养危险指数', value: num(nri, 3), primary: true },
        { label: '判定', value: nri < 0 ? '低风险' : nri < 1 ? '中等风险' : '高风险' },
        { label: '说明', value: 'NRI 越高表示血脂异常带来的营养代谢风险越大' },
      ];
    },
  },

  stbm: {
    intro: '体表面积 BSA：Mosteller 公式 √(身高cm×体重kg÷3600)，临床给药常用。',
    fields: [HEIGHT, WEIGHT],
    calc: (v) => {
      const h = Number(v.height), w = Number(v.weight);
      const mosteller = Math.sqrt((h * w) / 3600);
      const dubois = 0.007184 * Math.pow(h, 0.725) * Math.pow(w, 0.425);
      return [
        { label: '体表面积（Mosteller）', value: `${num(mosteller, 3)} m²`, primary: true },
        { label: '体表面积（Du Bois）', value: `${num(dubois, 3)} m²` },
      ];
    },
  },

  zhcs: {
    intro: '体质综合评分：从 BMI、腰高比、腰臀比三个维度给出 0-100 的参考分。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT, { key: 'waist', label: '腰围', type: 'number', unit: 'cm', required: true }, { key: 'hip', label: '臀围', type: 'number', unit: 'cm' }],
    calc: (v) => {
      const h = Number(v.height), w = Number(v.weight);
      const b = bmiOf(h, w);
      const whtr = Number(v.waist) / h;
      const whr = Number(v.hip) > 0 ? Number(v.waist) / Number(v.hip) : 0;
      let score = 100;
      score -= b < 18.5 ? 15 : b < 24 ? 0 : b < 28 ? 12 : 25;
      score -= whtr < 0.5 ? 0 : whtr < 0.6 ? 12 : 25;
      score -= whr > 0 ? (whr > (v.gender === '男' ? 0.9 : 0.85) ? 15 : 5) : 0;
      score = Math.max(0, Math.min(100, score));
      const level = score >= 85 ? '优秀' : score >= 70 ? '良好' : score >= 60 ? '一般' : '较差';
      return [
        { label: '体质综合评分', value: `${num(score, 0)} 分`, primary: true },
        { label: '等级', value: level },
        { label: 'BMI', value: `${num(b, 1)}（${bmiLevel(b)}）` },
        { label: '腰高比', value: num(whtr, 3) },
        { label: '腰臀比', value: whr ? num(whr, 3) : '未填写' },
      ];
    },
  },

  gaoya: {
    intro: '按中国高血压诊断标准：收缩压 ≥140 或舒张压 ≥90 判定为高血压。',
    fields: [
      { key: 'sys', label: '收缩压（高压）', type: 'number', unit: 'mmHg', required: true },
      { key: 'dia', label: '舒张压（低压）', type: 'number', unit: 'mmHg', required: true },
    ],
    calc: (v) => {
      const s = Number(v.sys), d = Number(v.dia);
      let level = '正常';
      if (s >= 180 || d >= 110) level = '3 级高血压（重度）';
      else if (s >= 160 || d >= 100) level = '2 级高血压（中度）';
      else if (s >= 140 || d >= 90) level = '1 级高血压（轻度）';
      else if (s >= 120 || d >= 80) level = '正常高值';
      const pulse = s - d;
      return [
        { label: '血压判定', value: level, primary: true },
        { label: '脉压差', value: `${num(pulse)} mmHg（参考 30~40）` },
        { label: '建议', value: level === '正常' || level === '正常高值' ? '低盐饮食、规律作息、每日监测' : '请尽快就医，遵医嘱用药' },
      ];
    },
  },

  zctw: {
    intro: '正常体温参考：腋温 36.0~37.0℃，口温 36.3~37.2℃，肛温 36.5~37.7℃。',
    fields: [
      { key: 't', label: '体温', type: 'number', unit: '℃', required: true },
      { key: 'part', label: '测量部位', type: 'select', default: '腋下', options: [{ label: '腋下', value: '腋下' }, { label: '口腔', value: '口腔' }, { label: '肛温', value: '肛温' }, { label: '腋温（发热标准）', value: '发热标准' }] },
    ],
    calc: (v) => {
      const t = Number(v.t);
      let range: [number, number];
      switch (v.part) {
        case '口腔': range = [36.3, 37.2]; break;
        case '肛温': range = [36.5, 37.7]; break;
        case '发热标准': range = [37.3, 41]; break;
        default: range = [36.0, 37.0];
      }
      let judge = t < range[0] ? '偏低' : t <= range[1] ? '正常' : t < 38 ? '低热' : t < 39 ? '中度发热' : '高热';
      return [
        { label: '体温判定', value: judge, primary: true },
        { label: `${v.part}正常范围`, value: `${range[0]} ~ ${range[1]} ℃` },
        { label: '体温计读数', value: `${num(t, 1)} ℃` },
      ];
    },
  },

  hxcs: {
    intro: '安静状态下正常呼吸频率：成人 12-20 次/分，青少年 18-25，儿童 20-30。',
    fields: [AGE],
    calc: (v) => {
      const a = Number(v.age);
      let range: [number, number];
      if (a <= 6) range = [20, 30];
      else if (a <= 17) range = [18, 25];
      else range = [12, 20];
      return [
        { label: '正常呼吸频率', value: `${range[0]} ~ ${range[1]} 次/分`, primary: true },
        { label: '每日呼吸次数', value: `约 ${num((range[0] + range[1]) / 2 * 24 * 60, 0)} 次/天` },
      ];
    },
  },

  tnb: {
    intro: '糖尿病饮食计算：按理想体重与碳水供能比（约 45%~55%）估算三大营养素分配。',
    fields: [GENDER, HEIGHT, WEIGHT, { key: 'bg', label: '空腹血糖', type: 'number', unit: 'mmol/L', default: '6.1' }],
    calc: (v) => {
      const h = Number(v.height);
      const [lo, hi] = bmiRange(h);
      const ideal = (lo + hi) / 2;
      const kcal = ideal * 30;
      const carb = (kcal * 0.5) / 4;
      const protein = (kcal * 0.2) / 4;
      const fat = (kcal * 0.3) / 9;
      const bg = Number(v.bg);
      return [
        { label: '建议每日热量', value: `${num(kcal)} kcal`, primary: true },
        { label: '碳水化合物', value: `${num(carb, 0)} g/天（三餐按 3:4:3 分配）` },
        { label: '蛋白质', value: `${num(protein, 0)} g/天` },
        { label: '脂肪', value: `${num(fat, 0)} g/天` },
        { label: '血糖提示', value: bg >= 7 ? '空腹血糖已达糖尿病诊断标准（≥7.0），请就医' : bg >= 6.1 ? '空腹血糖偏高（正常值 <6.1）' : '空腹血糖正常' },
      ];
    },
  },

  ngd: {
    intro: '尼古丁摄入量估算：每支香烟约含 1~2mg 尼古丁。',
    fields: [
      { key: 'per', label: '每日吸烟支数', type: 'number', unit: '支', required: true },
      { key: 'mg', label: '每支尼古丁含量', type: 'number', unit: 'mg', default: '1.2', step: '0.1' },
    ],
    calc: (v) => {
      const per = Number(v.per);
      const mg = Number(v.mg);
      const daily = per * mg;
      const level = daily < 10 ? '轻度依赖' : daily < 30 ? '中度依赖' : '重度依赖';
      return [
        { label: '每日尼古丁摄入量', value: `${num(daily, 1)} mg`, primary: true },
        { label: '依赖程度参考', value: level },
        { label: '年摄入量', value: `${num(daily * 365, 0)} mg` },
      ];
    },
  },

  xycb: {
    intro: '吸烟成本估算：烟钱 + 早逝带来的时间价值损失。',
    fields: [
      { key: 'per', label: '每日吸烟支数', type: 'number', unit: '支', required: true },
      { key: 'price', label: '每包价格', type: 'number', unit: '元', required: true },
      { key: 'years', label: '已吸烟年限', type: 'number', unit: '年', default: '10' },
    ],
    calc: (v) => {
      const per = Number(v.per), price = Number(v.price), years = Number(v.years);
      const perYear = (per / 20) * price * 365;
      const lifeLost = per * 11 * years * 365 * 150 / 365;
      return [
        { label: '每年烟钱支出', value: `${num(perYear)} 元`, primary: true },
        { label: '每年时间损失（每支约 11 分钟）', value: `约 ${num((per * 11 * 365) / 60 / 60, 0)} 小时` },
        { label: '已累计烟钱', value: `${num(perYear * years)} 元` },
        { label: '折算损失（按每小时 150 元计）', value: `${num(lifeLost)} 元` },
        { label: '戒烟每年可节省', value: `${num(perYear + lifeLost)} 元` },
      ];
    },
  },

  miao: {
    intro: '猫龄换算：前 2 年每年约等于人类 15 岁，之后每年约加 4 岁。',
    fields: [{ key: 'age', label: '猫的年龄', type: 'number', unit: '岁', required: true }],
    calc: (v) => {
      const a = Number(v.age);
      const human = a <= 2 ? a * 15 : 30 + (a - 2) * 4;
      return [
        { label: '相当于人类年龄', value: `约 ${num(human, 0)} 岁`, primary: true },
        { label: '对应阶段', value: human < 10 ? '幼猫' : human < 15 ? '少年猫' : human < 20 ? '青年猫' : '中老年猫' },
      ];
    },
  },

  dogage: {
    intro: '狗龄换算（按体型调整）：小型犬 1 年≈15 人年，大型犬 1 年≈12 人年。',
    fields: [
      { key: 'age', label: '狗的年龄', type: 'number', unit: '岁', required: true },
      { key: 'size', label: '体型', type: 'select', default: '小型犬', options: [{ label: '小型犬（<10kg）', value: '小型犬' }, { label: '中型犬（10-25kg）', value: '中型犬' }, { label: '大型犬（>25kg）', value: '大型犬' }] },
    ],
    calc: (v) => {
      const a = Number(v.age);
      const factor = v.size === '小型犬' ? 16 : v.size === '中型犬' ? 14.5 : 13;
      const human = a <= 2 ? a * factor : 24 + (a - 2) * (v.size === '小型犬' ? 4 : 5);
      return [
        { label: '相当于人类年龄', value: `约 ${num(human, 0)} 岁`, primary: true },
        { label: '换算依据', value: `${v.size}（经验公式）` },
      ];
    },
  },

  jirou: {
    intro: '肌肉潜力估算：用去脂体重（FFM）衡量肌肉量，结合 BMI 判断增肌空间。',
    fields: [GENDER, AGE, HEIGHT, WEIGHT],
    calc: (v) => {
      const h = Number(v.height), w = Number(v.weight), a = Number(v.age);
      const fat = bodyFat(v.gender, a, h, w);
      const ffm = w * (1 - fat / 100);
      const b = bmiOf(h, w);
      const space = b < 22 ? '较高（体脂低，可重点增肌）' : b < 28 ? '中等' : '偏低（建议先减脂）';
      return [
        { label: '去脂体重 FFM', value: `${num(ffm, 1)} kg`, primary: true },
        { label: '估算体脂率', value: `${num(fat, 1)} %` },
        { label: '肌肉重量', value: `约 ${num(ffm * 0.85, 1)} kg` },
        { label: '增肌空间', value: space },
      ];
    },
  },

  RM: {
    intro: '最大力量估算：Epley 公式 1RM = 重量 × (1 + 次数 ÷ 30)，并给出 Brzycki 交叉验证。',
    fields: [
      { key: 'weight', label: '负重', type: 'number', unit: 'kg', required: true },
      { key: 'reps', label: '完成次数', type: 'number', unit: '次', required: true },
    ],
    calc: (v) => {
      const w = Number(v.weight), r = Number(v.reps);
      if (r < 1) throw new Error('次数至少为 1');
      const epley = w * (1 + r / 30);
      const brzycki = w * (36 / (37 - r));
      return [
        { label: '1RM 估算（Epley）', value: `${num(epley, 1)} kg`, primary: true },
        { label: '1RM 估算（Brzycki）', value: `${num(brzycki, 1)} kg` },
        { label: '建议训练重量（80%~85%）', value: `${num(epley * 0.8, 1)} ~ ${num(epley * 0.85, 1)} kg` },
      ];
    },
  },

  peisu: {
    intro: '配速计算：总用时 ÷ 总距离。',
    fields: [
      { key: 'dist', label: '距离', type: 'number', unit: 'km', required: true },
      { key: 'min', label: '用时（分钟）', type: 'number', unit: '分钟', required: true },
      { key: 'sec', label: '用时（秒）', type: 'number', unit: '秒', default: '0' },
    ],
    calc: (v) => {
      const d = Number(v.dist);
      const sec = Number(v.min) * 60 + Number(v.sec);
      if (!d || !sec) throw new Error('请填写距离与用时');
      const pace = sec / d;
      const mm = Math.floor(pace / 60);
      const ss = Math.round(pace % 60);
      return [
        { label: '平均配速', value: `${mm} 分 ${ss} 秒 /公里`, primary: true },
        { label: '平均速度', value: `${num(d / (sec / 3600), 2)} km/h` },
        { label: '10 公里用时', value: `${Math.floor((pace * 10) / 60)} 分 ${Math.round((pace * 10) % 60)} 秒` },
      ];
    },
  },

  mlsps: {
    intro: '马拉松配速：输入总用时即可换算平均配速，并拆解每 5 公里用时。',
    fields: [
      { key: 'min', label: '总用时（小时）', type: 'number', unit: '小时', default: '3' },
      { key: 'min2', label: '总用时（分钟）', type: 'number', unit: '分钟', required: true },
      { key: 'sec', label: '总用时（秒）', type: 'number', unit: '秒', default: '0' },
    ],
    calc: (v) => {
      const total = Number(v.min) * 3600 + Number(v.min2) * 60 + Number(v.sec);
      if (!total) throw new Error('请填写用时');
      const pace = total / 42.195;
      const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
      return [
        { label: '平均配速', value: `${fmt(pace)} /公里`, primary: true },
        { label: '半马配速', value: `${fmt(pace * 1.05)} /公里` },
        { label: '每 5 公里用时', value: `${fmt(pace * 5)}（前 3 个），${fmt(pace * 5 * 1.02)}（后 2 个）` },
        { label: '平均速度', value: `${num((42.195 / (total / 3600)), 2)} km/h` },
      ];
    },
  },
};

function bmiRange(heightCm: number): [number, number] {
  const m = heightCm / 100;
  return [18.5 * m * m, 23.9 * m * m];
}

function mifflin(gender: string, age: number, height: number, weight: number): number {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === '男' ? base + 5 : base - 161;
}
