import type { CalcConfig, CalcResultRow } from './types';
import { num } from './units';

/** 综合所得月度税率表（累计预扣法） */
const SALARY_TABLE: [number, number, number][] = [
  [36000, 0.03, 0], [144000, 0.1, 2520], [300000, 0.2, 16920], [420000, 0.25, 31920],
  [660000, 0.3, 52920], [960000, 0.35, 85920], [Infinity, 0.45, 181920],
];

/** 年终奖单独计税表 */
const BONUS_TABLE: [number, number, number][] = [
  [3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660],
  [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160],
];

/** 个体户经营所得税五级超额累进 */
const BIZ_TABLE: [number, number, number][] = [
  [30000, 0.05, 0], [90000, 0.1, 1500], [300000, 0.2, 10500], [500000, 0.3, 40500], [Infinity, 0.35, 65500],
];

function taxOf(table: [number, number, number][], taxable: number): { tax: number; rate: number; deduct: number } {
  if (taxable <= 0) return { tax: 0, rate: 0, deduct: 0 };
  for (const [limit, rate, deduct] of table) {
    if (taxable <= limit) return { tax: taxable * rate - deduct, rate, deduct };
  }
  return { tax: 0, rate: 0, deduct: 0 };
}

/** 等额本息月供 */
export function monthlyPayment(principal: number, annualRate: number, months: number): { payment: number; total: number; interest: number } {
  if (months <= 0 || principal <= 0) return { payment: 0, total: 0, interest: 0 };
  const r = annualRate / 12;
  if (r === 0) {
    const p = principal / months;
    return { payment: p, total: principal, interest: 0 };
  }
  const payment = (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const total = payment * months;
  return { payment, total, interest: total - principal };
}

export const financeCalculators: Record<string, CalcConfig> = {
  geshui: {
    intro: '工资薪金个人所得税：累计预扣预缴法（按年累计应纳税所得额逐月预扣，年底汇算清缴）。',
    fields: [
      { key: 'salary', label: '税前月工资', type: 'number', unit: '元', required: true },
      { key: 'social', label: '社保公积金', type: 'number', unit: '元/月', default: '0' },
      { key: 'special', label: '专项附加扣除', type: 'number', unit: '元/月', default: '0' },
      { key: 'other', label: '其他扣除', type: 'number', unit: '元/月', default: '0' },
    ],
    calc: (v) => {
      const salary = Number(v.salary);
      const social = Number(v.social), special = Number(v.special), other = Number(v.other);
      const monthlyBase = 5000 + social + special + other;
      const monthTaxable = Math.max(0, salary - monthlyBase);
      const yearTaxable = Math.max(0, salary * 12 - monthlyBase * 12);
      const t = taxOf(SALARY_TABLE, yearTaxable);
      const monthTax = Math.max(0, monthTaxable * t.rate - t.deduct);
      return [
        { label: '全年应纳税所得额', value: `${num(yearTaxable, 2)} 元`, primary: true },
        { label: '全年应缴个税', value: `${num(t.tax, 2)} 元` },
        { label: '月均扣税', value: `${num(monthTax, 2)} 元` },
        { label: '税后月收入', value: `${num(salary - monthTax, 2)} 元` },
        { label: '年税后总收入', value: `${num(salary * 12 - t.tax, 2)} 元` },
        { label: '适用税率', value: `${(t.rate * 100).toFixed(0)}%（速算扣除 ${t.deduct}）` },
      ];
    },
  },

  geshuishuihou: {
    intro: '税后工资估算（考虑起征点、社保公积金与专项附加扣除）。',
    fields: [
      { key: 'salary', label: '税前月薪', type: 'number', unit: '元', required: true },
      { key: 'social', label: '社保公积金', type: 'number', unit: '元/月', default: '0' },
      { key: 'special', label: '专项附加扣除', type: 'number', unit: '元/月', default: '1000' },
      { key: 'months', label: '年发薪月数', type: 'number', unit: '月', default: '12' },
    ],
    calc: (v) => {
      const salary = Number(v.salary), social = Number(v.social), special = Number(v.special), months = Number(v.months);
      const base = 5000 + social + special;
      const monthTaxable = Math.max(0, salary - base);
      const yearTaxable = Math.max(0, salary * months - base * 12);
      const t = taxOf(SALARY_TABLE, yearTaxable);
      const afterMonthly = salary - social - Math.max(0, monthTaxable * t.rate - t.deduct);
      return [
        { label: '税后月收入', value: `${num(afterMonthly, 2)} 元`, primary: true },
        { label: '年税后总收入', value: `${num(afterMonthly * months, 2)} 元` },
        { label: '年缴纳个税', value: `${num(t.tax, 2)} 元` },
        { label: '年缴纳社保公积金', value: `${num(social * 12, 2)} 元` },
        { label: '到手比例', value: `${num((afterMonthly / salary) * 100, 1)}%` },
      ];
    },
  },

  nzj: {
    intro: '年终奖个人所得税：单独计税与并入综合所得两种方式对比。',
    fields: [
      { key: 'bonus', label: '年终奖金额', type: 'number', unit: '元', required: true },
      { key: 'salary', label: '全年工资收入', type: 'number', unit: '元', default: '0' },
      { key: 'base', label: '扣除项合计', type: 'number', unit: '元', default: '60000' },
    ],
    calc: (v) => {
      const bonus = Number(v.bonus), salary = Number(v.salary), base = Number(v.base);
      const t = taxOf(BONUS_TABLE, bonus);
      const separate = t.tax;
      const merged = taxOf(SALARY_TABLE, Math.max(0, salary + bonus - base)).tax - taxOf(SALARY_TABLE, Math.max(0, salary - base)).tax;
      const better = separate <= merged ? '单独计税' : '并入综合所得';
      return [
        { label: '单独计税税额', value: `${num(separate, 2)} 元`, primary: true },
        { label: '并入综合所得增加税额', value: `${num(merged, 2)} 元` },
        { label: '更划算方式', value: better },
        { label: '年终奖到手（单独计税）', value: `${num(bonus - separate, 2)} 元` },
        { label: '适用税率', value: `${(t.rate * 100).toFixed(0)}%（速算扣除 ${t.deduct}）` },
        { label: '提示', value: '年终奖按「全年一次性奖金」方式单独计税，一个纳税年度内只能适用一次' },
      ];
    },
  },

  laowu: {
    intro: '劳务报酬所得个税预扣：收入 ≤20000 扣 20%；20000-50000 扣 30% 减 2000；>50000 扣 40% 减 7000。',
    fields: [
      { key: 'income', label: '劳务报酬收入', type: 'number', unit: '元', required: true },
      { key: 'cost', label: '费用扣除方式', type: 'select', default: '20%', options: [{ label: '按 20% 定率扣除', value: '20' }, { label: '按 8000 定额扣除', value: '8000' }] },
    ],
    calc: (v) => {
      const income = Number(v.income);
      const taxable = v.cost === '8000' ? Math.max(0, income - 8000) : income * 0.8;
      let rate = 0.2, deduct = 0;
      if (taxable > 50000) { rate = 0.4; deduct = 7000; }
      else if (taxable > 20000) { rate = 0.3; deduct = 2000; }
      const tax = Math.max(0, taxable * rate - deduct);
      return [
        { label: '预扣预缴税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '适用预扣率', value: `${(rate * 100).toFixed(0)}%（速算扣除 ${deduct}）` },
        { label: '税后收入', value: `${num(income - tax, 2)} 元` },
      ];
    },
  },

  gaochou: {
    intro: '稿酬所得：每次收入减除费用（≤4000 减 800，>4000 减 20%）后按 20% 计税，再减征 30%。',
    fields: [{ key: 'income', label: '稿酬收入', type: 'number', unit: '元', required: true }],
    calc: (v) => {
      const income = Number(v.income);
      const cost = income <= 4000 ? 800 : income * 0.2;
      const taxable = Math.max(0, income - cost);
      const tax = taxable * 0.2 * 0.7;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '减除费用', value: `${num(cost, 2)} 元` },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '税后收入', value: `${num(income - tax, 2)} 元` },
        { label: '实际税负', value: `${num((tax / income) * 100, 2)}%` },
      ];
    },
  },

  ouran: {
    intro: '个人偶然所得：按收入额全额适用 20% 税率。',
    fields: [{ key: 'income', label: '偶然所得收入', type: 'number', unit: '元', required: true }],
    calc: (v) => {
      const income = Number(v.income);
      const tax = income * 0.2;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '税后收入', value: `${num(income - tax, 2)} 元` },
        { label: '税率', value: '20%（全额）' },
      ];
    },
  },

  texu: {
    intro: '特许权使用费所得：收入减除 20% 费用后按 20% 税率计税。',
    fields: [{ key: 'income', label: '特许权使用费收入', type: 'number', unit: '元', required: true }],
    calc: (v) => {
      const income = Number(v.income);
      const taxable = income * 0.8;
      const tax = taxable * 0.2;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '税后收入', value: `${num(income - tax, 2)} 元` },
      ];
    },
  },

  jingying: {
    intro: '个体工商户生产经营所得个税：收入 - 成本 - 费用 - 损失 = 应纳税所得额，适用 5 级超额累进。',
    fields: [
      { key: 'income', label: '营业收入', type: 'number', unit: '元', required: true },
      { key: 'cost', label: '成本费用', type: 'number', unit: '元', default: '0' },
      { key: 'loss', label: '经营损失', type: 'number', unit: '元', default: '0' },
    ],
    calc: (v) => {
      const taxable = Math.max(0, Number(v.income) - Number(v.cost) - Number(v.loss));
      const t = taxOf(BIZ_TABLE, taxable);
      return [
        { label: '应纳税额', value: `${num(t.tax, 2)} 元`, primary: true },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '适用税率', value: `${(t.rate * 100).toFixed(0)}%（速算扣除 ${t.deduct}）` },
        { label: '税后利润', value: `${num(taxable - t.tax, 2)} 元` },
      ];
    },
  },

  zulin: {
    intro: '财产租赁所得：收入减除费用（每月 800/1000/1500 元或 20%）后按 20% 计税。',
    fields: [
      { key: 'income', label: '租金收入', type: 'number', unit: '元', required: true },
      { key: 'months', label: '出租月数', type: 'number', unit: '月', default: '12' },
      { key: 'cost', label: '费用扣除', type: 'select', default: '20%', options: [{ label: '按 20% 定率扣除', value: 'rate' }, { label: '按每月 1000 元定额', value: 'fix' }] },
    ],
    calc: (v) => {
      const income = Number(v.income), months = Number(v.months);
      const cost = v.cost === 'fix' ? 1000 * months : income * 0.2;
      const taxable = Math.max(0, income - cost);
      const tax = taxable * 0.2;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '扣除费用', value: `${num(cost, 2)} 元` },
        { label: '税后租金', value: `${num(income - tax, 2)} 元` },
      ];
    },
  },

  chengbao: {
    intro: '承包经营承租经营所得：按经营所得 5 级超额累进税率计税。',
    fields: [
      { key: 'income', label: '经营收入', type: 'number', unit: '元', required: true },
      { key: 'cost', label: '成本费用', type: 'number', unit: '元', default: '0' },
    ],
    calc: (v) => {
      const taxable = Math.max(0, Number(v.income) - Number(v.cost));
      const t = taxOf(BIZ_TABLE, taxable);
      return [
        { label: '应纳税额', value: `${num(t.tax, 2)} 元`, primary: true },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '适用税率', value: `${(t.rate * 100).toFixed(0)}%` },
        { label: '税后所得', value: `${num(taxable - t.tax, 2)} 元` },
      ];
    },
  },

  caichan: {
    intro: '财产转让所得：收入 - 财产原值 - 合理费用 = 应纳税所得额，税率 20%。',
    fields: [
      { key: 'income', label: '转让收入', type: 'number', unit: '元', required: true },
      { key: 'origin', label: '财产原值', type: 'number', unit: '元', required: true },
      { key: 'fee', label: '合理费用', type: 'number', unit: '元', default: '0' },
    ],
    calc: (v) => {
      const taxable = Math.max(0, Number(v.income) - Number(v.origin) - Number(v.fee));
      const tax = taxable * 0.2;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '应纳税所得额', value: `${num(taxable, 2)} 元` },
        { label: '税后收入', value: `${num(Number(v.income) - tax, 2)} 元` },
      ];
    },
  },

  hongli: {
    intro: '利息、股息、红利所得：按每次收入额全额适用 20% 税率。',
    fields: [{ key: 'income', label: '利息股息红利收入', type: 'number', unit: '元', required: true }],
    calc: (v) => {
      const income = Number(v.income);
      const tax = income * 0.2;
      return [
        { label: '应纳税额', value: `${num(tax, 2)} 元`, primary: true },
        { label: '税后收入', value: `${num(income - tax, 2)} 元` },
        { label: '税率', value: '20%（全额）' },
      ];
    },
  },

  huankuan: {
    intro: '等额本息房贷计算：月供 = 贷款额 × 月利率 × (1+月利率)^期数 ÷ ((1+月利率)^期数 - 1)。',
    fields: [
      { key: 'amount', label: '贷款金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '年利率', type: 'number', unit: '%', default: '3.6', required: true },
      { key: 'years', label: '贷款年限', type: 'number', unit: '年', default: '30', required: true },
      { key: 'method', label: '还款方式', type: 'select', default: '等额本息', options: [{ label: '等额本息', value: '本息' }, { label: '等额本金', value: '本金' }] },
    ],
    calc: (v) => {
      const p = Number(v.amount), rate = Number(v.rate) / 100, months = Number(v.years) * 12;
      if (v.method === '本金') {
        const monthlyP = p / months;
        const first = monthlyP + p * rate / 12;
        const last = monthlyP + (p / months) * rate / 12;
        const interest = (first + last) / 2 * months - p;
        return [
          { label: '首月月供', value: `${num(first, 2)} 元`, primary: true },
          { label: '末月月供', value: `${num(last, 2)} 元` },
          { label: '月均还款', value: `${num((first + last) / 2, 2)} 元` },
          { label: '总利息', value: `${num(interest, 2)} 元` },
          { label: '还款总额', value: `${num(p + interest, 2)} 元` },
        ];
      }
      const r = monthlyPayment(p, rate, months);
      return [
        { label: '每月月供', value: `${num(r.payment, 2)} 元`, primary: true },
        { label: '还款总额', value: `${num(r.total, 2)} 元` },
        { label: '总利息', value: `${num(r.interest, 2)} 元` },
        { label: '利息占本金比例', value: `${num((r.interest / p) * 100, 1)}%` },
        { label: '首月利息 / 本金', value: `${num(p * rate / 12, 2)} 元 / ${num(r.payment - p * rate / 12, 2)} 元` },
      ];
    },
  },

  gongjijin: {
    intro: '公积金贷款额度估算（常见规则：不超过账户余额倍数、不超过房屋总价、不超过月缴存额倍数）。',
    fields: [
      { key: 'balance', label: '公积金账户余额', type: 'number', unit: '元', required: true },
      { key: 'deposit', label: '月缴存额（双边）', type: 'number', unit: '元', required: true },
      { key: 'price', label: '房屋总价', type: 'number', unit: '元', default: '0' },
      { key: 'times', label: '额度倍数（余额）', type: 'number', unit: '倍', default: '20' },
    ],
    calc: (v) => {
      const balance = Number(v.balance), deposit = Number(v.deposit), price = Number(v.price);
      const byBalance = balance * Number(v.times);
      const byDeposit = deposit * 12 * 10;
      const byPrice = price > 0 ? price * 0.6 : Infinity;
      const max = Math.min(byBalance, byDeposit, byPrice);
      return [
        { label: '可贷额度上限', value: `${num(max, 0)} 元`, primary: true },
        { label: '按余额倍数计算', value: `${num(byBalance, 0)} 元` },
        { label: '按月缴存额计算', value: `${num(byDeposit, 0)} 元` },
        { label: '按房价比例（60%）', value: price > 0 ? `${num(byPrice, 0)} 元` : '未填房价' },
        { label: '提示', value: '各地政策差异较大，以当地公积金中心核定为准' },
      ];
    },
  },

  fangdai: {
    intro: '组合贷款（公积金 + 商贷）月供计算。',
    fields: [
      { key: 'gjj', label: '公积金贷款额', type: 'number', unit: '元', required: true },
      { key: 'gjjRate', label: '公积金年利率', type: 'number', unit: '%', default: '2.6' },
      { key: 'sd', label: '商贷金额', type: 'number', unit: '元', required: true },
      { key: 'sdRate', label: '商贷年利率', type: 'number', unit: '%', default: '4.2' },
      { key: 'years', label: '贷款年限', type: 'number', unit: '年', default: '30' },
    ],
    calc: (v) => {
      const months = Number(v.years) * 12;
      const a = monthlyPayment(Number(v.gjj), Number(v.gjjRate) / 100, months);
      const b = monthlyPayment(Number(v.sd), Number(v.sdRate) / 100, months);
      const total = a.payment + b.payment;
      return [
        { label: '合计月供', value: `${num(total, 2)} 元`, primary: true },
        { label: '公积金月供', value: `${num(a.payment, 2)} 元` },
        { label: '商贷月供', value: `${num(b.payment, 2)} 元` },
        { label: '总利息', value: `${num(a.interest + b.interest, 2)} 元` },
        { label: '总还款额', value: `${num(a.total + b.total, 2)} 元` },
      ];
    },
  },

  daikuan: {
    intro: '贷款能力估算：按收入 - 支出后可用于还款的比例（一般不超过月收入的 40%）。',
    fields: [
      { key: 'income', label: '月收入', type: 'number', unit: '元', required: true },
      { key: 'expense', label: '月固定支出', type: 'number', unit: '元', default: '0' },
      { key: 'rate', label: '年利率', type: 'number', unit: '%', default: '4.2' },
      { key: 'years', label: '贷款年限', type: 'number', unit: '年', default: '30' },
    ],
    calc: (v) => {
      const income = Number(v.income), expense = Number(v.expense);
      const disposable = income - expense;
      const limit = disposable * 0.4;
      const months = Number(v.years) * 12;
      const r = Number(v.rate) / 100;
      const m = r / 12;
      const maxLoan = m === 0 ? limit * months : (limit * (Math.pow(1 + m, months) - 1)) / (m * Math.pow(1 + m, months));
      return [
        { label: '可用于还款的额度', value: `${num(limit, 2)} 元/月`, primary: true },
        { label: '可贷金额上限', value: `${num(maxLoan, 0)} 元` },
        { label: '月收入减支出', value: `${num(disposable, 2)} 元` },
        { label: '对应总利息（按上限）', value: `${num(limit * months - maxLoan, 0)} 元` },
        { label: '提示', value: '银行一般要求月负债收入比 ≤ 40%，且会参考征信' },
      ];
    },
  },

  chedai: {
    intro: '汽车贷款（等额本息）计算。',
    fields: [
      { key: 'price', label: '车辆总价', type: 'number', unit: '元', required: true },
      { key: 'down', label: '首付比例', type: 'number', unit: '%', default: '30' },
      { key: 'rate', label: '年利率', type: 'number', unit: '%', default: '3.5' },
      { key: 'years', label: '贷款年限', type: 'number', unit: '年', default: '5' },
    ],
    calc: (v) => {
      const price = Number(v.price), down = price * Number(v.down) / 100;
      const loan = Math.max(0, price - down);
      const r = monthlyPayment(loan, Number(v.rate) / 100, Number(v.years) * 12);
      return [
        { label: '月供', value: `${num(r.payment, 2)} 元`, primary: true },
        { label: '贷款金额', value: `${num(loan, 2)} 元` },
        { label: '首付金额', value: `${num(down, 2)} 元` },
        { label: '总利息', value: `${num(r.interest, 2)} 元` },
        { label: '还款总额', value: `${num(r.total, 2)} 元` },
      ];
    },
  },

  huabei: {
    intro: '花呗分期利息对比：不同分期期数的手续费与实际年化成本。',
    fields: [
      { key: 'bill', label: '账单金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '分期费率', type: 'number', unit: '%/期', default: '0.75', required: true },
    ],
    calc: (v) => {
      const bill = Number(v.bill), rate = Number(v.rate) / 100;
      const rows = [3, 6, 9, 12, 24].map((n) => {
        const fee = bill * rate * n;
        const monthly = (bill + fee) / n;
        const yearly = ((fee / bill) * 12 / n) * 100;
        return { n, fee, monthly, yearly };
      });
      const out: CalcResultRow[] = [{ label: '选择期数', value: '3 / 6 / 9 / 12 / 24 期', primary: true }];
      for (const r of rows) {
        out.push({ label: `${r.n} 期`, value: `手续费 ${num(r.fee, 2)} 元 | 月供 ${num(r.monthly, 2)} 元 | 年化约 ${num(r.yearly, 2)}%` });
      }
      return out;
    },
  },

  huabeizuidi: {
    intro: '花呗最低还款：当期需还本金 + 手续费，未还部分按日计息并滚入下期。',
    fields: [
      { key: 'bill', label: '当期账单', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '日利率', type: 'number', unit: '%', default: '0.05', step: '0.01' },
      { key: 'pay', label: '最低还款额', type: 'number', unit: '元', default: '0' },
    ],
    calc: (v) => {
      const bill = Number(v.bill);
      const rate = Number(v.rate) / 100;
      const pay = Number(v.pay) > 0 ? Number(v.pay) : bill * 0.1;
      const unpaid = Math.max(0, bill - pay);
      const interest = unpaid * rate * 30;
      return [
        { label: '当期最低还款额', value: `${num(pay, 2)} 元`, primary: true },
        { label: '剩余未还本金', value: `${num(unpaid, 2)} 元` },
        { label: '按 30 天估算利息', value: `${num(interest, 2)} 元` },
        { label: '下期需还（估）', value: `${num(unpaid + interest, 2)} 元` },
        { label: '提示', value: '最低还款会按日计息并滚入下期，长期使用成本很高' },
      ];
    },
  },

  wsdfq: {
    intro: '网商贷分期利息：等额本息 + 提前还款手续费测算。',
    fields: [
      { key: 'amount', label: '借款金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '年利率', type: 'number', unit: '%', default: '4.5' },
      { key: 'months', label: '分期月数', type: 'number', unit: '月', default: '12' },
      { key: 'prepay', label: '提前还款手续费', type: 'number', unit: '%', default: '1' },
    ],
    calc: (v) => {
      const p = Number(v.amount);
      const r = monthlyPayment(p, Number(v.rate) / 100, Number(v.months));
      return [
        { label: '月供', value: `${num(r.payment, 2)} 元`, primary: true },
        { label: '总利息', value: `${num(r.interest, 2)} 元` },
        { label: '总还款额', value: `${num(r.total, 2)} 元` },
        { label: '年化成本', value: `${num((r.interest / p) * (12 / Number(v.months)) * 100, 2)}%` },
        { label: '提前还款手续费（按全额）', value: `${num((p * Number(v.prepay)) / 100, 2)} 元` },
      ];
    },
  },

  zhaoshangzhangdan: {
    intro: '招商银行账单分期对比：不同期数的手续费与年化成本。',
    fields: [
      { key: 'bill', label: '账单金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '分期费率', type: 'number', unit: '%/期', default: '0.6' },
    ],
    calc: (v) => {
      const bill = Number(v.bill), rate = Number(v.rate) / 100;
      const out: CalcResultRow[] = [{ label: '对比方案', value: '3 / 6 / 12 / 18 / 24 期', primary: true }];
      for (const n of [3, 6, 12, 18, 24]) {
        const fee = bill * rate * n;
        out.push({ label: `${n} 期`, value: `手续费 ${num(fee, 2)} 元 | 月供 ${num((bill + fee) / n, 2)} 元 | 年化约 ${num(((fee / bill) * 12 / n) * 100, 2)}%` });
      }
      return out;
    },
  },

  ezhaodaifenqi: {
    intro: 'e 招贷分期对比：按不同期数测算手续费与真实年化。',
    fields: [
      { key: 'bill', label: '分期金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '分期费率', type: 'number', unit: '%/期', default: '0.75' },
    ],
    calc: (v) => {
      const bill = Number(v.bill), rate = Number(v.rate) / 100;
      const out: CalcResultRow[] = [{ label: '对比方案', value: '3 / 6 / 9 / 12 / 24 期', primary: true }];
      for (const n of [3, 6, 9, 12, 24]) {
        const fee = bill * rate * n;
        out.push({ label: `${n} 期`, value: `手续费 ${num(fee, 2)} 元 | 月供 ${num((bill + fee) / n, 2)} 元 | 年化约 ${num(((fee / bill) * 12 / n) * 100, 2)}%` });
      }
      return out;
    },
  },

  equitycacl: {
    intro: '股票估值指标：市盈率 PE、市净率 PB、股息率。',
    fields: [
      { key: 'price', label: '当前股价', type: 'number', unit: '元', required: true },
      { key: 'eps', label: '每股收益 EPS', type: 'number', unit: '元', default: '0' },
      { key: 'bvps', label: '每股净资产', type: 'number', unit: '元', default: '0' },
      { key: 'dividend', label: '每股分红', type: 'number', unit: '元', default: '0' },
    ],
    calc: (v) => {
      const p = Number(v.price), eps = Number(v.eps), bvps = Number(v.bvps), d = Number(v.dividend);
      const rows: CalcResultRow[] = [{ label: '当前股价', value: `${num(p, 2)} 元`, primary: true }];
      if (eps > 0) {
        const pe = p / eps;
        rows.push({ label: '市盈率 PE', value: `${num(pe, 2)}（${pe < 15 ? '低估区间参考' : pe < 30 ? '合理区间' : '偏高'}）` });
        rows.push({ label: '每股收益对应价', value: `EPS ${num(eps, 2)} 元` });
      }
      if (bvps > 0) rows.push({ label: '市净率 PB', value: num(p / bvps, 2) });
      if (d > 0) rows.push({ label: '股息率', value: `${num((d / p) * 100, 2)}%` });
      return rows;
    },
  },

  jiaoyifei: {
    intro: '股票交易费用：佣金（最低 5 元）、印花税（卖出 0.05%）、过户费（0.001%）。',
    fields: [
      { key: 'amount', label: '成交金额', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '佣金费率', type: 'number', unit: '%', default: '0.025', step: '0.001' },
      { key: 'side', label: '方向', type: 'select', default: '买入', options: [{ label: '买入', value: '买入' }, { label: '卖出', value: '卖出' }] },
    ],
    calc: (v) => {
      const amount = Number(v.amount);
      const commission = Math.max(5, (amount * Number(v.rate)) / 100);
      const stamp = v.side === '卖出' ? amount * 0.0005 : 0;
      const transfer = amount * 0.00001;
      const total = commission + stamp + transfer;
      return [
        { label: '交易总费用', value: `${num(total, 2)} 元`, primary: true },
        { label: '佣金', value: `${num(commission, 2)} 元` },
        { label: '印花税（卖出）', value: `${num(stamp, 2)} 元` },
        { label: '过户费', value: `${num(transfer, 2)} 元` },
        { label: '费率占成交额', value: `${num((total / amount) * 100, 3)}%` },
      ];
    },
  },

  yuebao: {
    intro: '余额宝等货币基金收益估算（按 7 日年化收益率单利计算）。',
    fields: [
      { key: 'amount', label: '本金', type: 'number', unit: '元', required: true },
      { key: 'rate', label: '年化收益率', type: 'number', unit: '%', default: '1.5', step: '0.01' },
      { key: 'days', label: '持有天数', type: 'number', unit: '天', default: '365' },
    ],
    calc: (v) => {
      const a = Number(v.amount), r = Number(v.rate) / 100, d = Number(v.days);
      const income = a * r * (d / 365);
      return [
        { label: '预计收益', value: `${num(income, 2)} 元`, primary: true },
        { label: '到期本息合计', value: `${num(a + income, 2)} 元` },
        { label: '日收益', value: `${num((a * r) / 365, 2)} 元` },
        { label: '万元一年收益', value: `${num(10000 * r, 0)} 元` },
      ];
    },
  },

  susongfei: {
    intro: '诉讼费（案件受理费）计算：按诉讼标的额分档累计。',
    fields: [
      { key: 'amount', label: '诉讼标的额', type: 'number', unit: '元', required: true },
    ],
    calc: (v) => {
      const a = Number(v.amount);
      const tiers: [number, number, number][] = [
        [10000, 0.005, 0], [100000, 0.004, 50], [200000, 0.003, 250], [500000, 0.002, 850],
        [1000000, 0.0015, 2350], [2000000, 0.001, 4850], [5000000, 0.0009, 8850], [Infinity, 0.0008, 13850],
      ];
      let fee = 0;
      let prev = 0;
      for (const [limit, rate, offset] of tiers) {
        if (a > prev) {
          const part = Math.min(a, limit) - prev;
          fee += part * rate - offset * (part / (limit - prev));
          if (a <= limit) break;
        }
        prev = limit;
      }
      return [
        { label: '案件受理费', value: `${num(fee, 2)} 元`, primary: true },
        { label: '诉讼标的额', value: `${num(a, 2)} 元` },
        { label: '占比', value: `${num((fee / a) * 100, 3)}%` },
        { label: '提示', value: '适用《诉讼费用交纳办法》，具体以法院核定为准' },
      ];
    },
  },
};
