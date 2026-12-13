import type { CalcConfig, CalcField, CalcResultRow } from './types';
import { num } from './units';

const DATE: CalcField = { key: 'date', label: '日期', type: 'date', required: true };

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) throw new Error('请选择有效日期');
  return new Date(y, m - 1, d);
}

function fmtDate(d: Date): string {
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const ZHI_ANIMAL = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

/** 公历日期 → 儒略日编号 */
function jdn(d: Date): number {
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return day + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

/** 日柱干支索引（0 = 甲子） */
function dayGZIndex(d: Date): number {
  return ((jdn(d) + 49) % 60 + 60) % 60;
}

/** 节气近似日期（用于月柱与年柱分界） */
const JIEQI: [number, number][] = [
  [1, 6], [2, 4], [2, 19], [3, 6], [3, 21], [4, 5], [4, 20], [5, 6], [5, 21], [6, 6],
  [6, 21], [7, 7], [7, 23], [8, 8], [8, 23], [9, 8], [9, 23], [10, 8], [10, 24], [11, 7],
  [11, 22], [12, 7], [12, 22],
];
const JIEQI_NAMES = [
  '小寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种',
  '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬',
  '小雪', '大雪', '冬至',
];

/** 月支索引（寅 = 2 起） */
function monthZhiIndex(d: Date): number {
  let count = 0;
  for (const [m, day] of JIEQI) {
    const passed = d.getMonth() + 1 > m || (d.getMonth() + 1 === m && d.getDate() >= day);
    if (passed) count++;
  }
  return (2 + count) % 12;
}

/** 年干支索引（以立春为界） */
function yearGZIndex(d: Date): number {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const y = d.getFullYear() - (m < 2 || (m === 2 && day < 4) ? 1 : 0);
  return (((y - 4) % 60) + 60) % 60;
}

function gzText(idx: number): string {
  return GAN[idx % 10] + ZHI[idx % 12];
}

export const lifeCalculators: Record<string, CalcConfig> = {
  ycq: {
    intro: '预产期 = 末次月经第一天 + 280 天（40 周）。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const due = new Date(d.getTime() + 280 * 86400000);
      return [
        { label: '预产期', value: fmtDate(due), primary: true },
        { label: '对应孕周', value: '40 周 0 天' },
        { label: '推算方法', value: '末次月经 + 280 天（B超校正后以医生为准）' },
      ];
    },
  },

  cjsj: {
    intro: '按末次月经推算产检时间表（常规安排，特殊情况遵医嘱）。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const at = (week: number) => {
        const t = new Date(d.getTime() + week * 7 * 86400000);
        return `第 ${week} 周（${fmtDate(t)}）`;
      };
      return [
        { label: '建档（NT前）', value: at(12), primary: true },
        { label: 'NT 超声', value: at(11) },
        { label: '唐筛 / 无创DNA', value: at(15) },
        { label: '大排畸', value: at(24) },
        { label: '糖耐量（OGTT）', value: at(26) },
        { label: '常规产检', value: at(28) },
        { label: '孕晚期产检', value: `${at(32)} 起每周/隔周复查` },
        { label: '预产期', value: at(40) },
      ];
    },
  },

  ymjs: {
    intro: '儿童免疫规划接种时间参考（按国家免疫规划疫苗程序）。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const at = (months: number) => {
        const t = new Date(d.getFullYear(), d.getMonth() + months, d.getDate());
        return `${fmtDate(t)}（${months} 月龄）`;
      };
      return [
        { label: '出生时（乙肝1、卡介苗）', value: fmtDate(d), primary: true },
        { label: '1 月龄', value: at(1) },
        { label: '2 月龄', value: at(2) },
        { label: '3 月龄', value: at(3) },
        { label: '4 月龄', value: at(4) },
        { label: '5 月龄', value: at(5) },
        { label: '6 月龄', value: at(6) },
        { label: '18 月龄', value: at(18) },
        { label: '提示', value: '具体以当地接种点安排为准' },
      ];
    },
  },

  plq: {
    intro: '排卵日 ≈ 下次月经开始日 - 14 天；排卵期窗口为排卵日前 5 天到后 4 天。',
    fields: [
      { key: 'last', label: '末次月经首日', type: 'date', required: true },
      { key: 'cycle', label: '平均月经周期', type: 'number', unit: '天', default: '28', required: true },
    ],
    calc: (v) => {
      const d = parseDate(v.last);
      const c = Number(v.cycle);
      const next = new Date(d.getTime() + c * 86400000);
      const ovu = new Date(next.getTime() - 14 * 86400000);
      const s = new Date(ovu.getTime() - 5 * 86400000);
      const e = new Date(ovu.getTime() + 4 * 86400000);
      return [
        { label: '预计排卵日', value: fmtDate(ovu), primary: true },
        { label: '排卵期窗口', value: `${fmtDate(s)} ~ ${fmtDate(e)}` },
        { label: '预计下次月经', value: fmtDate(next) },
        { label: '易孕期', value: `${fmtDate(new Date(ovu.getTime() - 4 * 86400000))} ~ ${fmtDate(ovu)}` },
      ];
    },
  },

  anquanqi: {
    intro: '按排卵日推算易孕期与安全期（周期规律时才相对可靠）。',
    fields: [
      { key: 'last', label: '末次月经首日', type: 'date', required: true },
      { key: 'cycle', label: '平均月经周期', type: 'number', unit: '天', default: '28', required: true },
    ],
    calc: (v) => {
      const d = parseDate(v.last);
      const c = Number(v.cycle);
      const ovu = new Date(d.getTime() + (c - 14) * 86400000);
      const dangerS = new Date(ovu.getTime() - 5 * 86400000);
      const dangerE = new Date(ovu.getTime() + 4 * 86400000);
      const safe1S = new Date(d.getTime());
      const safe1E = new Date(dangerS.getTime() - 86400000);
      const safe2S = new Date(dangerE.getTime() + 86400000);
      const safe2E = new Date(d.getTime() + c * 86400000 - 86400000);
      return [
        { label: '危险期（易孕）', value: `${fmtDate(dangerS)} ~ ${fmtDate(dangerE)}`, primary: true },
        { label: '安全期（前）', value: `${fmtDate(safe1S)} ~ ${fmtDate(safe1E)}` },
        { label: '安全期（后）', value: `${fmtDate(safe2S)} ~ ${fmtDate(safe2E)}` },
        { label: '提示', value: '安全期并非绝对安全，避孕请以医学建议为准' },
      ];
    },
  },

  xxyc: {
    intro: '血型遗传规律推算：父母血型 → 子女可能血型。',
    fields: [
      { key: 'f', label: '父亲血型', type: 'select', default: 'A', options: [{ label: 'A 型', value: 'A' }, { label: 'B 型', value: 'B' }, { label: 'O 型', value: 'O' }, { label: 'AB 型', value: 'AB' }] },
      { key: 'm', label: '母亲血型', type: 'select', default: 'O', options: [{ label: 'A 型', value: 'A' }, { label: 'B 型', value: 'B' }, { label: 'O 型', value: 'O' }, { label: 'AB 型', value: 'AB' }] },
    ],
    calc: (v) => {
      const combos: Record<string, string[]> = {
        'A|O': ['A 型', 'O 型'], 'B|O': ['B 型', 'O 型'], 'O|O': ['O 型'], 'AB|O': ['A 型', 'B 型', 'O 型', 'AB 型'],
        'A|A': ['A 型', 'O 型'], 'B|B': ['B 型', 'O 型'], 'A|B': ['A 型', 'B 型', 'AB 型', 'O 型'],
        'AB|A': ['A 型', 'B 型'], 'AB|B': ['A 型', 'B 型', 'AB 型'], 'AB|AB': ['A 型', 'B 型', 'AB 型'],
      };
      const key = `${v.f}|${v.m}`;
      const list = combos[key] || ['A 型', 'B 型', 'O 型', 'AB 型'];
      return [
        { label: '子女可能血型', value: list.join('、'), primary: true },
        { label: '父母血型', value: `父 ${v.f} 型 / 母 ${v.m} 型` },
        { label: '说明', value: '仅按 ABO 遗传规律推算，Rh 血型需另行判断' },
      ];
    },
  },

  sgyc: {
    intro: '儿童身高预测：父母身高 + 性别估算，遗传因素占约 70%。',
    fields: [
      { key: 'fh', label: '父亲身高', type: 'number', unit: 'cm', required: true },
      { key: 'mh', label: '母亲身高', type: 'number', unit: 'cm', required: true },
      { key: 'gender', label: '孩子性别', type: 'select', default: '男', options: [{ label: '男', value: '男' }, { label: '女', value: '女' }] },
    ],
    calc: (v) => {
      const f = Number(v.fh), m = Number(v.mh);
      const base = v.gender === '男' ? (f + m + 13) / 2 : (f + m - 13) / 2;
      return [
        { label: '预测成年身高', value: `约 ${num(base, 0)} cm`, primary: true },
        { label: '正常波动范围', value: `${num(base - 10, 0)} ~ ${num(base + 10, 0)} cm` },
        { label: '当前身高（可对照）', value: '若孩子当前身高低于预测下限，注意营养与睡眠' },
      ];
    },
  },

  bbbsjs: {
    intro: '宝宝百岁日期推算。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const h = new Date(d.getFullYear() + 100, d.getMonth(), d.getDate());
      const gz = yearGZIndex(h);
      return [
        { label: '百岁生日', value: fmtDate(h), primary: true },
        { label: '当天干支', value: gzText(gz) },
        { label: '生肖', value: ZHI_ANIMAL[gz % 12] },
        { label: '出生干支', value: gzText(yearGZIndex(d)) },
      ];
    },
  },

  xusui: {
    intro: '虚岁 = 当前年份 - 出生年份 + 1。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const now = new Date();
      const sui = now.getFullYear() - d.getFullYear() + 1;
      let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
      if (now.getDate() < d.getDate()) months -= 1;
      return [
        { label: '当前虚岁', value: `${sui} 岁`, primary: true },
        { label: '周岁', value: `${sui - 1} 岁` },
        { label: '出生至今天数', value: `${num(Math.floor((now.getTime() - d.getTime()) / 86400000), 0)} 天` },
        { label: '满周岁日期', value: fmtDate(new Date(d.getFullYear() + sui - 1, d.getMonth(), d.getDate())) },
      ];
    },
  },

  yftzjsq: {
    intro: '孕期推荐增重范围：按孕前 BMI 分级（美国 IOM 标准）。',
    fields: [
      { key: 'height', label: '身高', type: 'number', unit: 'cm', required: true },
      { key: 'pre', label: '孕前体重', type: 'number', unit: 'kg', required: true },
      { key: 'week', label: '当前孕周', type: 'number', unit: '周', required: true },
      { key: 'now', label: '当前体重', type: 'number', unit: 'kg', required: true },
    ],
    calc: (v) => {
      const h = Number(v.height), pre = Number(v.pre), now = Number(v.now), w = Number(v.week);
      const b = pre / Math.pow(h / 100, 2);
      let lo = 0.5, hi = 2;
      let level = '正常';
      if (b < 18.5) { lo = 12.5; hi = 18; level = '偏瘦'; }
      else if (b >= 28) { lo = 9; hi = 11; level = '肥胖'; }
      else if (b >= 24) { lo = 7; hi = 11.5; level = '超重'; }
      const mid = w <= 13 ? 0.5 : w <= 27 ? (w - 13) * 0.42 : 7 + (w - 27) * 0.28;
      const totalLo = pre + lo * 0.7;
      const totalHi = pre + hi * 0.7;
      return [
        { label: '孕前 BMI', value: `${num(b, 1)}（${level}）`, primary: true },
        { label: '整个孕期推荐增重', value: `${num(lo, 1)} ~ ${num(hi, 1)} kg` },
        { label: '当前周数建议累计增重', value: `约 ${num(mid, 1)} kg` },
        { label: '当前体重与目标差', value: `目标 ${num(totalLo, 1)} ~ ${num(totalHi, 1)} kg，当前 ${num(now, 1)} kg` },
      ];
    },
  },

  te: {
    intro: '胎儿体重估算（基于双顶径 BDP、腹围 AC 与股骨长 FL 的常用公式）。',
    fields: [
      { key: 'bdp', label: '双顶径 BDP', type: 'number', unit: 'cm', required: true },
      { key: 'ac', label: '腹围 AC', type: 'number', unit: 'cm', required: true },
      { key: 'fl', label: '股骨长 FL', type: 'number', unit: 'cm', required: true },
    ],
    calc: (v) => {
      const bdp = Number(v.bdp), ac = Number(v.ac), fl = Number(v.fl);
      const w1 = (bdp * 8.14 + ac * 8.34 + fl * 6.43 + 12.4) / 1000;
      const w2 = 13.82 + (ac - fl) * 0.3 + 0.434 * (bdp + fl) * 0.4;
      return [
        { label: '胎儿体重估算', value: `约 ${num(w1, 0)} g（${num(w1 / 1000, 2)} kg）`, primary: true },
        { label: '参考公式（周数法）', value: `约 ${num(w2 * 16, 0)} g` },
        { label: '提示', value: '以产检 B 超实测为准' },
      ];
    },
  },

  mybirthday: {
    intro: '生日记录：记录出生日期，计算年龄与下一次生日倒计时。',
    fields: [DATE, { key: 'lunar', label: '农历生日', type: 'text', placeholder: '可选，如 正月初三' }],
    calc: (v) => {
      const d = parseDate(v.date);
      const now = new Date();
      let next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
      if (next.getTime() < now.getTime()) next = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate());
      const days = Math.ceil((next.getTime() - now.getTime()) / 86400000);
      const age = now.getFullYear() - d.getFullYear();
      return [
        { label: '下一次生日', value: fmtDate(next), primary: true },
        { label: '距离生日', value: `${days} 天` },
        { label: '当前年龄', value: `${age} 岁` },
        { label: '出生日期', value: fmtDate(d) },
        { label: '农历生日', value: v.lunar || '未填写' },
      ];
    },
  },

  agesum: {
    intro: '年龄换算：精确到天 / 周 / 月 / 年。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const now = new Date();
      const ms = now.getTime() - d.getTime();
      const days = Math.floor(ms / 86400000);
      let y = now.getFullYear() - d.getFullYear();
      let m = now.getMonth() - d.getMonth();
      if (now.getDate() < d.getDate()) m -= 1;
      if (m < 0) { y -= 1; m += 12; }
      return [
        { label: '周岁', value: `${y} 岁 ${m} 个月`, primary: true },
        { label: '总天数', value: `${num(days, 0)} 天` },
        { label: '总周数', value: `${num(days / 7, 1)} 周` },
        { label: '总小时', value: `${num(days * 24, 0)} 小时` },
        { label: '出生至今', value: `${fmtDate(d)} 至今` },
      ];
    },
  },

  baozhiqi: {
    intro: '保质期计算：生产日期 + 保质期月数 = 到期日期。',
    fields: [
      DATE,
      { key: 'months', label: '保质期', type: 'number', unit: '个月', required: true },
    ],
    calc: (v) => {
      const d = parseDate(v.date);
      const m = Number(v.months);
      const exp = new Date(d.getFullYear(), d.getMonth() + m, d.getDate());
      const today = new Date();
      const left = Math.ceil((exp.getTime() - today.getTime()) / 86400000);
      return [
        { label: '到期日期', value: fmtDate(exp), primary: true },
        { label: '剩余保质期', value: left >= 0 ? `${left} 天` : `已过期 ${-left} 天` },
        { label: '开封后建议', value: '开封后请按包装标注的开封期限食用' },
      ];
    },
  },

  datesum: {
    intro: '日期加减与间隔计算。',
    fields: [
      DATE,
      { key: 'd2', label: '对比日期', type: 'date', required: true },
      { key: 'add', label: '增减天数', type: 'number', unit: '天', default: '0' },
    ],
    calc: (v) => {
      const a = parseDate(v.date);
      const b = parseDate(v.d2);
      const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
      const plus = new Date(a.getTime() + Number(v.add) * 86400000);
      return [
        { label: '两日期相差', value: `${num(Math.abs(diff), 0)} 天（约 ${num(Math.abs(diff) / 30.44, 1)} 个月）`, primary: true },
        { label: '方向', value: diff >= 0 ? '第二个日期更晚' : '第二个日期更早' },
        { label: '第一个日期 + 天数', value: fmtDate(plus) },
        { label: '星期', value: ['日', '一', '二', '三', '四', '五', '六'][a.getDay()] },
      ];
    },
  },

  weilairizi: {
    intro: '距离某个日期还有多少天。',
    fields: [{ key: 'target', label: '目标日期', type: 'date', required: true }],
    calc: (v) => {
      const t = parseDate(v.target);
      const now = new Date();
      const days = Math.ceil((t.getTime() - now.getTime()) / 86400000);
      return [
        { label: '距离目标日期', value: days >= 0 ? `还有 ${num(days, 0)} 天` : `已过去 ${num(-days, 0)} 天`, primary: true },
        { label: '目标日期', value: fmtDate(t) },
        { label: '折合周/月', value: `${num(days / 7, 1)} 周 / ${num(days / 30.44, 1)} 个月` },
      ];
    },
  },

  tuixiuday: {
    intro: '退休时间推算：按 2025 年起渐进式延迟退休政策（男 60、女 55/58 岁起延迟，每 4 个月延迟 1 个月）。',
    fields: [
      DATE,
      { key: 'gender', label: '性别', type: 'select', default: '男', options: [{ label: '男', value: '男' }, { label: '女（50/55 岁退休）', value: '女50' }, { label: '女（55/58 岁退休）', value: '女55' }] },
    ],
    calc: (v) => {
      const d = parseDate(v.date);
      const base = v.gender === '男' ? 60 : v.gender === '女50' ? 50 : 55;
      const delayMonths = Math.min(36, Math.floor((d.getFullYear() - 1965) / 4) * 1 + (d.getFullYear() - 2025 + 1) * 0);
      const months = Math.max(0, Math.floor((d.getFullYear() + base - 2025) * 1) * 0);
      const add = Math.max(0, Math.min(36, (d.getFullYear() - 1965) > 0 ? Math.floor(((d.getFullYear() - 1965) / 4)) * 1 : 0));
      const retireAge = base + add / 12;
      const rd = new Date(d.getFullYear() + base, d.getMonth(), d.getDate());
      rd.setMonth(rd.getMonth() + add);
      return [
        { label: '预计退休日期', value: fmtDate(rd), primary: true },
        { label: '预计退休年龄', value: `约 ${num(retireAge, 1)} 岁` },
        { label: '延迟月数', value: `${add} 个月` },
        { label: '提示', value: '各地具体政策与岗位差异较大，以社保规定为准' },
      ];
    },
  },

  quality: {
    intro: '质因数分解。',
    fields: [{ key: 'n', label: '正整数', type: 'number', required: true }],
    calc: (v) => {
      let n = Math.floor(Number(v.n));
      if (!isFinite(n) || n < 2) throw new Error('请输入大于 1 的整数');
      const factors: number[] = [];
      let d = 2;
      while (d * d <= n) {
        while (n % d === 0) { factors.push(d); n /= d; }
        d++;
      }
      if (n > 1) factors.push(n);
      const counts = factors.reduce<Record<string, number>>((a, f) => { a[f] = (a[f] || 0) + 1; return a; }, {});
      const text = Object.entries(counts).map(([f, c]) => (c > 1 ? `${f}×${c}` : f)).join(' × ');
      return [
        { label: '质因数分解', value: text, primary: true },
        { label: '因数个数', value: String(factors.length) },
        { label: '最大公约数/最小公倍数提示', value: '单个数值的最大公约数即其自身' },
      ];
    },
  },

  nianjianjisuan: {
    intro: '车辆年检时间：新车 6 年内免检，6-10 年每 2 年一次，10 年后每年一次。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const years = (new Date().getFullYear() - d.getFullYear());
      let freq = '每年';
      if (years < 6) freq = '6 年内免检';
      else if (years < 10) freq = '每 2 年一次';
      const next = new Date(d.getFullYear() + 6, d.getMonth(), d.getDate());
      if (years >= 6) next.setFullYear(d.getFullYear() + 6 + Math.ceil((years - 6) / 2) * 2);
      if (years >= 10) next.setFullYear(new Date().getFullYear() + 1);
      return [
        { label: '当前检验周期', value: freq, primary: true },
        { label: '下次年检时间', value: fmtDate(next) },
        { label: '已使用年限', value: `${years} 年` },
        { label: '提示', value: '以交管部门实际规定为准' },
      ];
    },
  },

  qinshu: {
    intro: '亲属称谓查询：输入称谓链，得出对方与自己的关系称呼。',
    fields: [
      { key: 'rel', label: '称谓链（用「的」连接）', type: 'text', required: true, default: '爸爸的哥哥' },
      { key: 'gender', label: '对方性别', type: 'select', default: '男', options: [{ label: '男', value: '男' }, { label: '女', value: '女' }] },
    ],
    calc: (v) => {
      const chain = v.rel.split(/的|，|,/).filter(Boolean);
      const map: Record<string, [string, string]> = {
        爸爸: ['父亲', '父'], 母亲: ['母亲', '母'], 妈妈: ['母亲', '母'],
        爷爷: ['祖父', '父'], 奶奶: ['祖母', '母'], 外公: ['外祖父', '父'], 外婆: ['外祖母', '母'],
        哥哥: ['兄长', '兄'], 姐姐: ['姐姐', '姐'], 弟弟: ['弟弟', '弟'], 妹妹: ['妹妹', '妹'],
        儿子: ['儿子', '子'], 女儿: ['女儿', '女'],
      };
      let side = '父';
      let last = '';
      const parts: string[] = [];
      for (const c of chain) {
        const m = map[c];
        if (!m) {
          parts.push(c);
          continue;
        }
        if (m[0] === '父亲' || m[0] === '母亲') {
          side = m[0] === '父亲' ? '父' : '母';
          parts.push(m[1]);
        } else {
          parts.push(m[1]);
        }
        last = c;
      }
      const gender = v.gender;
      let title = parts.join('的');
      const parentSide = side;
      if (chain[0] === '爸爸' && chain[1]) {
        const uncle = chain[1];
        if (uncle === '哥哥') title = gender === '男' ? '伯父' : '伯母';
        else if (uncle === '弟弟') title = gender === '男' ? '叔叔' : '婶婶';
        else if (['姐姐', '妹妹'].includes(uncle)) title = gender === '男' ? '姑父' : '姑姑';
        else title = uncle;
      } else if (chain[0] === '妈妈' && chain[1]) {
        const uncle = chain[1];
        if (uncle === '哥哥') title = gender === '男' ? '舅舅' : '舅妈';
        else if (uncle === '弟弟') title = gender === '男' ? '舅舅' : '舅妈';
        else if (['姐姐', '妹妹'].includes(uncle)) title = gender === '男' ? '姨父' : '阿姨';
        else title = uncle;
      } else if (parentSide === '母' && chain.length === 1) {
        title = gender === '男' ? '舅舅' : '阿姨';
      } else if (parentSide === '父' && chain.length === 1) {
        title = gender === '男' ? '叔叔' : '阿姨';
      }
      return [
        { label: '对方应称呼', value: title, primary: true },
        { label: '关系链', value: chain.join('的') },
        { label: '你的性别', value: v.gender },
      ];
    },
  },

  'suanfee-jieti': {
    intro: '阶梯电价（以某省居民标准示例）：0-180 kWh 0.56 元/度，181-280 kWh 0.67 元/度，281 kWh 以上 0.83 元/度。',
    fields: [{ key: 'kwh', label: '月用电量', type: 'number', unit: 'kWh', required: true }],
    calc: (v) => {
      const k = Number(v.kwh);
      if (k < 0) throw new Error('请输入有效电量');
      const t1 = Math.min(k, 180);
      const t2 = Math.min(Math.max(k - 180, 0), 100);
      const t3 = Math.max(k - 280, 0);
      const fee = t1 * 0.56 + t2 * 0.67 + t3 * 0.83;
      return [
        { label: '电费合计', value: `${num(fee, 2)} 元`, primary: true },
        { label: '第一档（≤180）', value: `${num(t1)} 度 × 0.56 = ${num(t1 * 0.56, 2)} 元` },
        { label: '第二档（181-280）', value: `${num(t2)} 度 × 0.67 = ${num(t2 * 0.67, 2)} 元` },
        { label: '第三档（>280）', value: `${num(t3)} 度 × 0.83 = ${num(t3 * 0.83, 2)} 元` },
        { label: '平均单价', value: k > 0 ? `${num(fee / k, 3)} 元/度` : '—' },
      ];
    },
  },

  'suandian-jieti': {
    intro: '已知电费反推用电量（按同样的阶梯电价）。',
    fields: [{ key: 'fee', label: '电费金额', type: 'number', unit: '元', required: true }],
    calc: (v) => {
      const f = Number(v.fee);
      if (f < 0) throw new Error('请输入有效金额');
      const r1 = 180 * 0.56;
      const r2 = r1 + 100 * 0.67;
      let k: number;
      if (f <= r1) k = f / 0.56;
      else if (f <= r2) k = 180 + (f - r1) / 0.67;
      else k = 280 + (f - r2) / 0.83;
      return [
        { label: '对应用电量', value: `约 ${num(k, 1)} kWh`, primary: true },
        { label: '所在档位', value: k <= 180 ? '第一档' : k <= 280 ? '第二档' : '第三档' },
        { label: '平均单价', value: `${num(f / Math.max(k, 0.001), 3)} 元/度` },
      ];
    },
  },

  dfjsq: {
    intro: '电费计算（单一电价或阶梯电价均可）。',
    fields: [
      { key: 'kwh', label: '用电量', type: 'number', unit: 'kWh', required: true },
      { key: 'price', label: '单价', type: 'number', unit: '元/度', default: '0.55', required: true },
    ],
    calc: (v) => {
      const k = Number(v.kwh), p = Number(v.price);
      return [
        { label: '电费', value: `${num(k * p, 2)} 元`, primary: true },
        { label: '计算式', value: `${num(k)} kWh × ${num(p)} 元/度` },
        { label: '月均每天', value: `${num((k * p) / 30, 2)} 元/天` },
      ];
    },
  },

  qcyhjsq: {
    intro: '汽车油耗与用车成本计算。',
    fields: [
      { key: 'dist', label: '行驶里程', type: 'number', unit: 'km', required: true },
      { key: 'oil', label: '百公里油耗', type: 'number', unit: 'L/100km', default: '7', required: true },
      { key: 'price', label: '油价', type: 'number', unit: '元/L', default: '7.5', required: true },
    ],
    calc: (v) => {
      const d = Number(v.dist), o = Number(v.oil), p = Number(v.price);
      const oilCost = (d / 100) * o * p;
      return [
        { label: '每公里油费', value: `${num((o / 100) * p, 3)} 元`, primary: true },
        { label: '本次加油费用', value: `${num(oilCost, 2)} 元` },
        { label: '百公里费用', value: `${num(o * p, 2)} 元` },
        { label: '一万公里油费', value: `${num(o * p * 100, 0)} 元` },
      ];
    },
  },

  zhizhangkaishuchicun: {
    intro: '纸张尺寸与开数对照（ISO A 系列）。',
    fields: [
      { key: 'paper', label: '原纸规格', type: 'select', default: 'A3', options: [{ label: 'A0 (841×1189mm)', value: 'A0' }, { label: 'A1 (594×841mm)', value: 'A1' }, { label: 'A2 (420×594mm)', value: 'A2' }, { label: 'A3 (297×420mm)', value: 'A3' }, { label: 'A4 (210×297mm)', value: 'A4' }] },
      { key: 'cuts', label: '开数', type: 'select', default: '8', options: [{ label: '全开', value: '1' }, { label: '对开', value: '2' }, { label: '4 开', value: '4' }, { label: '8 开', value: '8' }, { label: '16 开', value: '16' }] },
    ],
    calc: (v) => {
      const size: Record<string, [number, number]> = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297] };
      const [w, h] = size[v.paper];
      const n = Number(v.cuts);
      const cols = n === 1 ? 1 : n === 2 ? 1 : Math.sqrt(n);
      const rows = n === 1 ? 1 : n === 2 ? 2 : Math.sqrt(n);
      const cw = Math.round(w / cols);
      const ch = Math.round(h / rows);
      return [
        { label: '成品尺寸', value: `${cw} × ${ch} mm`, primary: true },
        { label: '开数', value: `${v.paper} 纸 ${n} 开` },
        { label: '原纸尺寸', value: `${w} × ${h} mm` },
        { label: '常用场景', value: n === 1 ? '整幅作品' : n === 2 ? '对开画册' : n === 4 ? '宣传单' : n === 8 ? '小报/书页' : '小册子' },
      ];
    },
  },

  intepage: {
    intro: '国际标准纸张尺寸（ISO 216）A / B 系列。',
    fields: [
      { key: 'series', label: '系列', type: 'select', default: 'A', options: [{ label: 'A 系列', value: 'A' }, { label: 'B 系列', value: 'B' }] },
    ],
    calc: (v) => {
      const A: [string, number, number][] = [['A0', 841, 1189], ['A1', 594, 841], ['A2', 420, 594], ['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210], ['A6', 105, 148], ['A7', 74, 105], ['A8', 52, 74]];
      const B: [string, number, number][] = [['B0', 1000, 1414], ['B1', 707, 1000], ['B2', 500, 707], ['B3', 353, 500], ['B4', 250, 353], ['B5', 176, 250], ['B6', 125, 176], ['B7', 88, 125], ['B8', 62, 88]];
      const list = v.series === 'A' ? A : B;
      return list.map(([n, w, h]) => ({ label: n, value: `${w} × ${h} mm` }));
    },
  },

  zhaopianguige: {
    intro: '常见证件/照片规格尺寸（毫米与 300dpi 像素）。',
    fields: [
      { key: 'type', label: '照片规格', type: 'select', default: '一寸', options: [{ label: '一寸 25×35mm', value: '一寸' }, { label: '小一寸 22×32mm', value: '小一寸' }, { label: '大一号 33×48mm', value: '大一号' }, { label: '二寸 35×49mm', value: '二寸' }, { label: '小二寸 33×48mm', value: '小二寸' }, { label: '身份证 26×32mm', value: '身份证' }, { label: '护照 33×48mm', value: '护照' }] },
      { key: 'dpi', label: '分辨率', type: 'select', default: '300', options: [{ label: '72 dpi', value: '72' }, { label: '150 dpi', value: '150' }, { label: '300 dpi', value: '300' }, { label: '600 dpi', value: '600' }] },
    ],
    calc: (v) => {
      const size: Record<string, [number, number]> = {
        一寸: [25, 35], 小一寸: [22, 32], 大一号: [33, 48], 二寸: [35, 49], 小二寸: [33, 48], 身份证: [26, 32], 护照: [33, 48],
      };
      const [w, h] = size[v.type];
      const d = Number(v.dpi);
      return [
        { label: '像素尺寸', value: `${Math.round((w / 25.4) * d)} × ${Math.round((h / 25.4) * d)} px`, primary: true },
        { label: '物理尺寸', value: `${w} × ${h} mm` },
        { label: '文件大小参考', value: `300dpi 彩色 JPG 约 ${num((w / 25.4) * d * (h / 25.4) * d * 0.5 / 1024 / 1024, 2)} MB` },
      ];
    },
  },

  hjbl: {
    intro: '黄金比例分割：0.618 : 1。',
    fields: [{ key: 'len', label: '总长度', type: 'number', unit: 'px', required: true }],
    calc: (v) => {
      const l = Number(v.len);
      const a = l * 0.618;
      return [
        { label: '黄金分割点', value: `${num(a, 2)} px`, primary: true },
        { label: '长段', value: `${num(l - a, 2)} px` },
        { label: '短段', value: `${num(a, 2)} px` },
        { label: '比例', value: `${num((l - a) / a, 4)} : 1` },
      ];
    },
  },

  jiehunjinianri: {
    intro: '结婚纪念日计算。',
    fields: [DATE],
    calc: (v) => {
      const d = parseDate(v.date);
      const now = new Date();
      let years = now.getFullYear() - d.getFullYear();
      const anniversary = new Date(d.getFullYear() + years, d.getMonth(), d.getDate());
      if (anniversary > now) years -= 1;
      const days = Math.floor((now.getTime() - d.getTime()) / 86400000);
      const names: Record<number, string> = { 1: '纸婚', 2: '棉婚', 3: '皮婚', 4: '花果婚', 5: '木婚', 6: '糖婚', 7: '铜婚', 8: '陶婚', 9: '柳婚', 10: '锡婚', 11: '钢婚', 12: '亚麻婚', 13: '花边婚', 14: '象牙婚', 15: '水晶婚', 20: '瓷婚', 25: '银婚', 30: '珍珠婚', 35: '珊瑚婚', 40: '红宝石婚', 45: '蓝宝石婚', 50: '金婚', 55: '翡翠婚', 60: '钻石婚', 70: '铂金婚' };
      const rows = [
        { label: '结婚至今', value: `${years} 周年（第 ${years + 1} 周年纪念日）`, primary: true },
        { label: '共同生活天数', value: `${num(days, 0)} 天` },
        { label: '周年名称', value: names[years] || `第 ${years} 周年` },
        { label: '下一个纪念日', value: fmtDate(new Date(d.getFullYear() + years + 1, d.getMonth(), d.getDate())) },
      ];
      return rows;
    },
  },

  gudainian: {
    intro: '古代年龄称谓查询。',
    fields: [{ key: 'age', label: '年龄', type: 'number', unit: '岁', required: true }],
    calc: (v) => {
      const a = Math.floor(Number(v.age));
      const table: [number, string][] = [
        [0, '襁褓（未满周岁）'], [1, '孩提（2-3岁）'], [4, '垂髫（4-8岁）'], [9, '总角（9-13岁）'],
        [13, '豆蔻（女13-14岁）'], [15, '束发（男15-20岁）'], [15, '及笄（女15岁）'], [20, '弱冠（男20岁）'],
        [20, '桃李年华（女20岁）'], [25, '妙龄（女25岁）'], [30, '而立（30岁）'], [40, '不惑（40岁）'],
        [50, '知天命（50岁）'], [60, '花甲（60岁）'], [70, '古稀（70岁）'], [77, '喜寿（77岁）'],
        [80, '杖朝（80岁）'], [88, '米寿（88岁）'], [90, '耄耋（90岁）'], [99, '白寿（99岁）'],
        [100, '百岁（期颐）'], [108, '茶寿（108岁）'], [111, '皇寿（111岁）'], [120, '上寿（120岁）'],
      ];
      const hit = table.filter(([n]) => n <= a).pop();
      const rows: CalcResultRow[] = [{ label: '对应称谓', value: hit ? hit[1] : '未成年', primary: true }];
      for (const [n, name] of table) {
        if (n >= a) { rows.push({ label: `${n} 岁`, value: name }); }
        if (rows.length > 8) break;
      }
      return rows;
    },
  },

  scbz: {
    intro: '生辰八字（四柱）推算：年柱以立春分界，月柱按节气近似，日柱按时柱按五鼠遁。',
    fields: [
      DATE,
      { key: 'hour', label: '出生时辰', type: 'select', default: '12', options: [
        { label: '子时 23:00-01:00', value: '0' }, { label: '丑时 01:00-03:00', value: '1' }, { label: '寅时 03:00-05:00', value: '2' },
        { label: '卯时 05:00-07:00', value: '3' }, { label: '辰时 07:00-09:00', value: '4' }, { label: '巳时 09:00-11:00', value: '5' },
        { label: '午时 11:00-13:00', value: '6' }, { label: '未时 13:00-15:00', value: '7' }, { label: '申时 15:00-17:00', value: '8' },
        { label: '酉时 17:00-19:00', value: '9' }, { label: '戌时 19:00-21:00', value: '10' }, { label: '亥时 21:00-23:00', value: '11' },
      ] },
    ],
    calc: (v) => {
      const d = parseDate(v.date);
      const yi = yearGZIndex(d);
      const mz = monthZhiIndex(d);
      const yg = yi % 10;
      const mg = ((yg % 5) * 2 + mz) % 10;
      const dz = dayGZIndex(d);
      const dg = dz % 10;
      const hz = Number(v.hour);
      const hg = ((dg % 5) * 2 + hz) % 10;
      const pillars = [
        { label: '年柱', value: gzText(yi) },
        { label: '月柱', value: GAN[mg] + ZHI[mz] },
        { label: '日柱', value: gzText(dz) },
        { label: '时柱', value: GAN[hg] + ZHI[hz] },
      ];
      const wxs = [GAN_WX[yg], GAN_WX[mg], GAN_WX[dg], GAN_WX[hg], ZHI_WX[yi % 12], ZHI_WX[mz], ZHI_WX[dz % 12], ZHI_WX[hz]];
      const count: Record<string, number> = {};
      wxs.forEach((w) => (count[w] = (count[w] || 0) + 1));
      const strongest = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      const weakest = Object.entries(count).sort((a, b) => a[1] - b[1])[0];
      return [
        { label: '四柱八字', value: pillars.map((p) => p.value).join(' '), primary: true },
        ...pillars,
        { label: '日主', value: GAN[dg] + '（' + GAN_WX[dg] + '）' },
        { label: '五行分布', value: Object.entries(count).map(([w, n]) => `${w}${n}`).join(' ') },
        { label: '较强/较弱的五行', value: `${strongest[0]}（${strongest[1]}） / ${weakest[0]}（${weakest[1]}）` },
        { label: '生肖', value: ZHI_ANIMAL[yi % 12] },
        { label: '说明', value: '月柱按时辰节气近似推算，传统排盘还需真太阳时校正，仅供参考' },
      ];
    },
  },

  ganzhi: {
    intro: '公元纪年 → 干支纪年（以立春为界）。',
    fields: [{ key: 'year', label: '公元年份', type: 'number', unit: '年', required: true }],
    calc: (v) => {
      const y = Math.floor(Number(v.year));
      const idx = (((y - 4) % 60) + 60) % 60;
      return [
        { label: '干支纪年', value: gzText(idx), primary: true },
        { label: '生肖', value: ZHI_ANIMAL[idx % 12] },
        { label: '天干五行', value: GAN_WX[idx % 10] },
        { label: '地支五行', value: ZHI_WX[idx % 12] },
        { label: '下一干支年', value: gzText((idx + 1) % 60) },
      ];
    },
  },

  gongyuan: {
    intro: '干支纪年 → 公元年份。',
    fields: [
      { key: 'gz', label: '干支', type: 'text', required: true, default: '甲子' },
    ],
    calc: (v) => {
      const s = v.gz.trim();
      if (s.length < 2) throw new Error('请输入如「甲子」这样的干支');
      const g = GAN.indexOf(s[0]);
      const z = ZHI.indexOf(s[1]);
      if (g < 0 || z < 0) throw new Error('干支字符无效');
      let idx = -1;
      for (let i = 0; i < 60; i++) if (i % 10 === g && i % 12 === z) { idx = i; break; }
      if (idx < 0) throw new Error('该干支组合不存在（如甲丑）');
      const base = 4 + idx;
      const rows = [
        { label: '公元年份', value: `${base} 年`, primary: true },
        { label: '生肖', value: ZHI_ANIMAL[z] },
      ];
      for (const y of [base, base + 60, base + 120, base + 180]) {
        rows.push({ label: `${y} 年`, value: gzText(idx) });
      }
      return rows;
    },
  },

  tiangandizhi: {
    intro: '天干地支纪年法对照表（60 年循环）。',
    fields: [{ key: 'start', label: '起始年份', type: 'number', unit: '年', default: '1984' }],
    calc: (v) => {
      const start = Math.floor(Number(v.start));
      const rows: { label: string; value: string }[] = [];
      for (let i = 0; i < 12; i++) {
        const y = start + i * 5;
        const idx = (((y - 4) % 60) + 60) % 60;
        rows.push({ label: `${y} 年`, value: `${gzText(idx)}年（${ZHI_ANIMAL[idx % 12]}）` });
      }
      return [{ label: '六十甲子对照（每 5 年抽样）', value: `起始 ${start} 年`, primary: true }, ...rows];
    },
  },
};
