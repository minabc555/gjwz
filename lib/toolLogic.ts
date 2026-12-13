/**
 * 通用工具逻辑库 —— 纯函数，被 GenericTool 调用。
 * 所有处理都在浏览器本地完成，不上传数据。
 * 每个逻辑返回 { output, msg? } 或抛错。
 */

export type LogicResult = { output: string; msg?: string };

export interface ToolAction {
  label: string;
  key: string;
}

// ============ 编码 / 解码 ============
function base64Encode(s: string): string {
  // 支持中文：先 UTF-8 编码
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
function base64Decode(s: string): string {
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// ============ 哈希（Web Crypto，异步） ============
async function hash(algo: string, s: string): Promise<string> {
  const data = new TextEncoder().encode(s);
  const buf = await crypto.subtle.digest(algo, data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// 简易 MD5 实现（纯 JS，避免额外依赖）
function md5(s: string): string {
  function safeAdd(x: number, y: number) {
    const lsw = (x & 0xffff) + (y & 0xffff);
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function bitRotateLeft(num: number, cnt: number) {
    return (num << cnt) | (num >>> (32 - cnt));
  }
  function md5cmn(q: number, a: number, b: number, x: number, s: number, t: number) {
    return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
  }
  function md5ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function md5gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function md5hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function md5ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(c ^ (b | ~d), a, b, x, s, t);
  }
  function binl2hex(b: number[]) {
    const hex = '0123456789abcdef';
    let str = '';
    for (let i = 0; i < b.length; i++) {
      const v = b[i] >>> 0;
      // 每个 32 位整数输出 4 字节 = 8 个十六进制字符（小端序）
      for (let j = 0; j < 4; j++) {
        const byte = (v >>> (j * 8)) & 0xff;
        str += hex[(byte >>> 4) & 0xf] + hex[byte & 0xf];
      }
    }
    return str;
  }
  function str2binl(str: string) {
    const out: number[] = [];
    for (let i = 0; i < str.length * 8; i += 8) {
      out[i >> 5] |= (str.charCodeAt(i / 8) & 0xff) << i % 32;
    }
    return out;
  }
  const x = str2binl(unescape(encodeURIComponent(s)));
  const len = s.length * 8;
  x[len >> 5] |= 0x80 << len % 32;
  x[(((len + 64) >>> 9) << 4) + 14] = len;
  let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  for (let i = 0; i < x.length; i += 16) {
    const oa = a, ob = b, oc = c, od = d;
    a = md5ff(a, b, c, d, x[i], 7, -680876936);
    d = md5ff(d, a, b, c, x[i + 1], 12, -389564586);
    c = md5ff(c, d, a, b, x[i + 2], 17, 606105819);
    b = md5ff(b, c, d, a, x[i + 3], 22, -1044525330);
    a = md5ff(a, b, c, d, x[i + 4], 7, -176418897);
    d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
    c = md5ff(c, d, a, b, x[i + 6], 17, -1473231341);
    b = md5ff(b, c, d, a, x[i + 7], 22, -45705983);
    a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416);
    d = md5ff(d, a, b, c, x[i + 9], 12, -1958414417);
    c = md5ff(c, d, a, b, x[i + 10], 17, -42063);
    b = md5ff(b, c, d, a, x[i + 11], 22, -1990404162);
    a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682);
    d = md5ff(d, a, b, c, x[i + 13], 12, -40341101);
    c = md5ff(c, d, a, b, x[i + 14], 17, -1502002290);
    b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);
    a = md5gg(a, b, c, d, x[i + 1], 5, -165796510);
    d = md5gg(d, a, b, c, x[i + 6], 9, -1069501632);
    c = md5gg(c, d, a, b, x[i + 11], 14, 643717713);
    b = md5gg(b, c, d, a, x[i], 20, -373897302);
    a = md5gg(a, b, c, d, x[i + 5], 5, -701558691);
    d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
    c = md5gg(c, d, a, b, x[i + 15], 14, -660478335);
    b = md5gg(b, c, d, a, x[i + 4], 20, -405537848);
    a = md5gg(a, b, c, d, x[i + 9], 5, 568446438);
    d = md5gg(d, a, b, c, x[i + 14], 9, -1019803690);
    c = md5gg(c, d, a, b, x[i + 3], 14, -187363961);
    b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
    a = md5gg(a, b, c, d, x[i + 13], 5, -1444681467);
    d = md5gg(d, a, b, c, x[i + 2], 9, -51403784);
    c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473);
    b = md5gg(b, c, d, a, x[i + 12], 20, -1926607734);
    a = md5hh(a, b, c, d, x[i + 5], 4, -378558);
    d = md5hh(d, a, b, c, x[i + 8], 11, -2022574463);
    c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562);
    b = md5hh(b, c, d, a, x[i + 14], 23, -35309556);
    a = md5hh(a, b, c, d, x[i + 1], 4, -1530992060);
    d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
    c = md5hh(c, d, a, b, x[i + 7], 16, -155497632);
    b = md5hh(b, c, d, a, x[i + 10], 23, -1094730640);
    a = md5hh(a, b, c, d, x[i + 13], 4, 681279174);
    d = md5hh(d, a, b, c, x[i], 11, -358537222);
    c = md5hh(c, d, a, b, x[i + 3], 16, -722521979);
    b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
    a = md5hh(a, b, c, d, x[i + 9], 4, -640364487);
    d = md5hh(d, a, b, c, x[i + 12], 11, -421815835);
    c = md5hh(c, d, a, b, x[i + 15], 16, 530742520);
    b = md5hh(b, c, d, a, x[i + 2], 23, -995338651);
    a = md5ii(a, b, c, d, x[i], 6, -198630844);
    d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
    c = md5ii(c, d, a, b, x[i + 14], 15, -1416354905);
    b = md5ii(b, c, d, a, x[i + 5], 21, -57434055);
    a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571);
    d = md5ii(d, a, b, c, x[i + 3], 10, -1894986606);
    c = md5ii(c, d, a, b, x[i + 10], 15, -1051523);
    b = md5ii(b, c, d, a, x[i + 1], 21, -2054922799);
    a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359);
    d = md5ii(d, a, b, c, x[i + 15], 10, -30611744);
    c = md5ii(c, d, a, b, x[i + 6], 15, -1560198380);
    b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
    a = md5ii(a, b, c, d, x[i + 4], 6, -145523070);
    d = md5ii(d, a, b, c, x[i + 11], 10, -1120210379);
    c = md5ii(c, d, a, b, x[i + 2], 15, 718787259);
    b = md5ii(b, c, d, a, x[i + 9], 21, -343485551);
    a = safeAdd(a, oa); b = safeAdd(b, ob); c = safeAdd(c, oc); d = safeAdd(d, od);
  }
  return binl2hex([a, b, c, d]);
}

// ============ 文本处理 ============
function lines(s: string) { return s.split(/\r?\n/); }

const textOps: Record<string, (s: string) => string> = {
  dedupe: (s) => Array.from(new Set(lines(s))).join('\n'),
  trim: (s) => lines(s).map((l) => l.trim()).join('\n'),
  removeEmpty: (s) => lines(s).filter((l) => l.trim() !== '').join('\n'),
  addEmptyLine: (s) => lines(s).join('\n\n'),
  reverseLines: (s) => lines(s).reverse().join('\n'),
  quoteEach: (s) => lines(s).map((l) => `"${l}"`).join('\n'),
  commaEach: (s) => lines(s).map((l) => `${l},`).join('\n'),
  upper: (s) => s.toUpperCase(),
  lower: (s) => s.toLowerCase(),
  titleCase: (s) => s.replace(/\b\w/g, (c) => c.toUpperCase()),
  toFullWidth: (s) => s.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0)),
  toHalfWidth: (s) => s.replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)),
  count: (s) => {
    const cn = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
    const en = (s.match(/[a-zA-Z]+/g) || []).length;
    const num = (s.match(/\d+/g) || []).length;
    const chars = s.replace(/\s/g, '').length;
    return `总字符（不含空格）：${chars}\n中文字：${cn}\n英文单词：${en}\n数字串：${num}\n行数：${lines(s).length}`;
  },
  reversed: (s) => Array.from(s).reverse().join(''),
  extractPhone: (s) => (s.match(/1[3-9]\d{9}/g) || []).join('\n'),
  extractEmail: (s) => (s.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).join('\n'),
  extractUrl: (s) => (s.match(/https?:\/\/[^\s]+/g) || []).join('\n'),
  padZero: (s) => lines(s).map((l) => (/^\d+$/.test(l.trim()) ? String(Number(l)) : l)).join('\n'),
};

// 数字转中文大写金额
function numberToChinese(s: string): string {
  const n = parseFloat(s);
  if (isNaN(n)) return '请输入有效数字';
  const digits = '零壹贰叁肆伍陆柒捌玖';
  const units = ['', '拾', '佰', '仟'];
  const bigUnits = ['', '万', '亿', '兆'];
  const neg = n < 0;
  let int = Math.floor(Math.abs(n));
  const dec = Math.abs(n) % 1;
  let result = '';
  let sectionIdx = 0;
  if (int === 0) result = '零';
  while (int > 0) {
    let section = int % 10000;
    let secStr = '';
    let zero = false;
    for (let i = 0; i < 4 && section > 0; i++) {
      const d = section % 10;
      if (d === 0) {
        if (secStr && !zero) { secStr = '零' + secStr; zero = true; }
      } else {
        secStr = digits[d] + units[i] + secStr;
        zero = false;
      }
      section = Math.floor(section / 10);
    }
    if (secStr) result = secStr + bigUnits[sectionIdx] + result;
    int = Math.floor(int / 10000);
    sectionIdx++;
  }
  let out = (neg ? '负' : '') + result + '元';
  if (dec > 0) {
    const jiao = Math.floor(dec * 10);
    const fen = Math.round(dec * 100) % 10;
    if (jiao > 0) out += digits[jiao] + '角';
    if (fen > 0) out += digits[fen] + '分';
    if (jiao === 0 && fen > 0) out = out.replace('元', '元零');
  } else {
    out += '整';
  }
  return out;
}

// 时间戳转换
function timestamp(input: string): string {
  const s = input.trim();
  if (!s) {
    const now = Date.now();
    return `当前时间戳（毫秒）：${now}\n当前时间戳（秒）：${Math.floor(now / 1000)}\n当前时间：${new Date().toLocaleString('zh-CN')}`;
  }
  const n = Number(s);
  if (isNaN(n)) return '请输入有效时间戳';
  const ms = s.length <= 10 ? n * 1000 : n;
  const d = new Date(ms);
  return `时间戳：${n}\n本地时间：${d.toLocaleString('zh-CN')}\nUTC 时间：${d.toUTCString()}\nISO：${d.toISOString()}`;
}

// IP 与数字互转
function ip2number(s: string): string {
  const ip = s.trim().split('.').map(Number);
  if (ip.length !== 4 || ip.some((n) => isNaN(n) || n < 0 || n > 255)) return '请输入有效 IPv4 地址';
  const num = ((ip[0] << 24) | (ip[1] << 16) | (ip[2] << 8) | ip[3]) >>> 0;
  return `IP：${s.trim()}\n数值：${num}`;
}
function number2ip(s: string): string {
  const n = Number(s.trim());
  if (isNaN(n) || n < 0 || n > 4294967295) return '请输入 0 ~ 4294967295 的数字';
  return `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
}

// 进制转换
function baseConvert(s: string, from: number, to: number): string {
  const n = parseInt(s.trim(), from);
  if (isNaN(n)) return '输入无效';
  return n.toString(to);
}

// 摩斯密码
const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};
function toMorse(s: string): string {
  return s.toUpperCase().split('').map((c) => (c === ' ' ? '/' : (MORSE[c] || c))).join(' ');
}
function fromMorse(s: string): string {
  const rev: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  return s.split(/[\s/]+/).filter(Boolean).map((c) => (c === '/' ? ' ' : (rev[c] || c))).join('');
}

// HTML 转义
function htmlEscape(s: string): string {
  const map: Record<string, string> = {
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  };
  return s.replace(/[&<>"']/g, (c) => map[c] ?? c);
}
function htmlUnescape(s: string): string {
  const map: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'",
  };
  return s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => map[e] ?? _);
}

// URL 编解码
function urlEncode(s: string) { return encodeURIComponent(s); }
function urlDecode(s: string) { try { return decodeURIComponent(s); } catch { return '解码失败，请检查输入'; } }

// 转义字符
function escapeChars(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}
function unescapeChars(s: string): string {
  return s.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
}

// JSON 相关
function jsonFormat(s: string): string { return JSON.stringify(JSON.parse(s), null, 2); }
function jsonMinify(s: string): string { return JSON.stringify(JSON.parse(s)); }
function jsonSort(s: string): string {
  function sortObj(o: unknown): unknown {
    if (Array.isArray(o)) return o.map(sortObj);
    if (o && typeof o === 'object') {
      return Object.keys(o as object).sort().reduce((acc: Record<string, unknown>, k) => {
        acc[k] = sortObj((o as Record<string, unknown>)[k]); return acc;
      }, {});
    }
    return o;
  }
  return JSON.stringify(sortObj(JSON.parse(s)), null, 2);
}

// 文本转 HTML 段落
function textToHtml(s: string): string {
  return s.split(/\n\s*\n/).map((p) => `<p>${htmlEscape(p).replace(/\n/g, '<br>')}</p>`).join('\n');
}

// CSV 转表格
function csvToTable(s: string): string {
  const rows = s.trim().split(/\r?\n/).map((r) => r.split(','));
  if (!rows.length) return '';
  let out = '<table border="1" cellpadding="6" cellspacing="0">\n<thead><tr>';
  rows[0].forEach((h) => (out += `<th>${htmlEscape(h.trim())}</th>`));
  out += '</tr></thead>\n<tbody>';
  rows.slice(1).forEach((row) => {
    out += '<tr>';
    row.forEach((c) => (out += `<td>${htmlEscape(c.trim())}</td>`));
    out += '</tr>';
  });
  return out + '</tbody>\n</table>';
}

// 文本对比（按行）
function textDiff(s: string): string {
  const parts = s.split(/\n?=====+\n?|-----+\n?/);
  if (parts.length < 2) return '请用一行 ===== 或 ----- 分隔两段文本\n例如：\n文本A\n=====\n文本B';
  const a = lines(parts[0]); const b = lines(parts[1]);
  const setB = new Set(b); const setA = new Set(a);
  const onlyA = a.filter((l) => !setB.has(l));
  const onlyB = b.filter((l) => !setA.has(l));
  return `【仅在 A】(${onlyA.length})\n${onlyA.join('\n') || '(无)'}\n\n【仅在 B】(${onlyB.length})\n${onlyB.join('\n') || '(无)'}`;
}

// 随机数
function randomNums(s: string): string {
  const cfg = s.trim().split(/\s+/).map(Number);
  const min = isNaN(cfg[0]) ? 1 : cfg[0];
  const max = isNaN(cfg[1]) ? 100 : cfg[1];
  const count = isNaN(cfg[2]) ? 10 : Math.min(cfg[2], 1000);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(Math.floor(Math.random() * (max - min + 1)) + min);
  return out.join(', ');
}

// 生成密码
function genPassword(s: string): string {
  const len = Math.min(Math.max(parseInt(s) || 16, 4), 128);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

// UUID
function genUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// 当前时间/时区
function worldTime(): string {
  const now = new Date();
  const zones = [
    ['北京时间 (UTC+8)', 'Asia/Shanghai'],
    ['东京 (UTC+9)', 'Asia/Tokyo'],
    ['伦敦 (UTC+0)', 'Europe/London'],
    ['纽约 (UTC-5)', 'America/New_York'],
    ['洛杉矶 (UTC-8)', 'America/Los_Angeles'],
  ];
  return zones.map(([name, tz]) =>
    `${name}：${now.toLocaleString('zh-CN', { timeZone: tz })}`
  ).join('\n');
}

// ============ 逻辑分发 ============
export async function runLogic(key: string, input: string): Promise<LogicResult> {
  switch (key) {
    case 'b64enc': return { output: base64Encode(input) };
    case 'b64dec': return { output: base64Decode(input) };
    case 'urlenc': return { output: urlEncode(input) };
    case 'urldec': return { output: urlDecode(input) };
    case 'htmlEscape': return { output: htmlEscape(input) };
    case 'htmlUnescape': return { output: htmlUnescape(input) };
    case 'escape': return { output: escapeChars(input) };
    case 'unescape': return { output: unescapeChars(input) };
    case 'md5': return { output: md5(input) };
    case 'sha1': return { output: await hash('SHA-1', input) };
    case 'sha256': return { output: await hash('SHA-256', input) };
    case 'sha384': return { output: await hash('SHA-384', input) };
    case 'sha512': return { output: await hash('SHA-512', input) };
    case 'dedupe': return { output: textOps.dedupe(input) };
    case 'trim': return { output: textOps.trim(input) };
    case 'removeEmpty': return { output: textOps.removeEmpty(input) };
    case 'addEmptyLine': return { output: textOps.addEmptyLine(input) };
    case 'reverseLines': return { output: textOps.reverseLines(input) };
    case 'quoteEach': return { output: textOps.quoteEach(input) };
    case 'commaEach': return { output: textOps.commaEach(input) };
    case 'upper': return { output: textOps.upper(input) };
    case 'lower': return { output: textOps.lower(input) };
    case 'titleCase': return { output: textOps.titleCase(input) };
    case 'fullWidth': return { output: textOps.toFullWidth(input) };
    case 'halfWidth': return { output: textOps.toHalfWidth(input) };
    case 'count': return { output: textOps.count(input) };
    case 'reversed': return { output: textOps.reversed(input) };
    case 'extractPhone': return { output: textOps.extractPhone(input) };
    case 'extractEmail': return { output: textOps.extractEmail(input) };
    case 'extractUrl': return { output: textOps.extractUrl(input) };
    case 'padZero': return { output: textOps.padZero(input) };
    case 'chnum': return { output: numberToChinese(input) };
    case 'timestamp': return { output: timestamp(input) };
    case 'ip2num': return { output: ip2number(input) };
    case 'num2ip': return { output: number2ip(input) };
    case 'bin2dec': return { output: baseConvert(input, 2, 10) };
    case 'dec2bin': return { output: baseConvert(input, 10, 2) };
    case 'hex2dec': return { output: baseConvert(input, 16, 10) };
    case 'dec2hex': return { output: baseConvert(input, 10, 16) };
    case 'toMorse': return { output: toMorse(input) };
    case 'fromMorse': return { output: fromMorse(input) };
    case 'jsonFormat': return { output: jsonFormat(input) };
    case 'jsonMinify': return { output: jsonMinify(input) };
    case 'jsonSort': return { output: jsonSort(input) };
    case 'text2html': return { output: textToHtml(input) };
    case 'csv2table': return { output: csvToTable(input) };
    case 'textDiff': return { output: textDiff(input) };
    case 'random': return { output: randomNums(input) };
    case 'password': return { output: genPassword(input) };
    case 'uuid': return { output: genUuid() };
    case 'worldTime': return { output: worldTime() };
    case 'timeBetween': return { output: calcTimeBetween(input) };
    case 'chmod': return { output: chmodCalc(input) };
    case 'identity': return { output: input };
    default: return { output: '该工具逻辑尚未实现', msg: 'unsupported' };
  }
}

function calcTimeBetween(s: string): string {
  const parts = s.trim().split(/\n/);
  if (parts.length < 2) return '输入两行时间，例如：\n2026-01-01 00:00:00\n2026-12-31 23:59:59';
  const a = new Date(parts[0]); const b = new Date(parts[1]);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return '时间格式无效';
  const diff = Math.abs(b.getTime() - a.getTime());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `相差：${days} 天 ${hours} 小时 ${mins} 分钟\n总秒数：${Math.floor(diff / 1000)}`;
}

function chmodCalc(s: string): string {
  const m = s.trim();
  if (/^\d{3,4}$/.test(m)) {
    const digits = m.length === 3 ? '0' + m : m;
    const toStr = (d: number) => {
      const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
      return map[d] || '???';
    };
    return `${m} = -${toStr(+digits[1])}${toStr(+digits[2])}${toStr(+digits[3])}`;
  }
  return '请输入 3 或 4 位数字，如 755 或 0644';
}
