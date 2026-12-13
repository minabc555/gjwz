/**
 * Edge TTS（微软 Edge 浏览器朗读服务）浏览器端直连实现。
 *
 * 关键点：
 * 1. Sec-MS-GEC v2 令牌在浏览器里自行计算（算法移植自 edge-tts 7.4.2，行为逐字节一致）。
 *    该令牌与 Sec-MS-GEC-Version 都放在 URL 查询参数里，因此无需自定义请求头，
 *    浏览器原生 WebSocket 即可直连，无需后端代理。
 * 2. 服务端要求请求的 User-Agent 为 Edge（包含 "edge"），浏览器无法伪造，
 *    因此该工具在 Edge 浏览器中体验完整，其他浏览器会提示用户。
 */

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const WIN_EPOCH = 11644473600;
const S_TO_NS = 1e9;
const MASK = 0xffffffff;

const ROUND_CONSTANTS = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0xcfa32ba, 0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6,
  0xf0c31573, 0x7058ce4e, 0x7188e606, 0x0e5ab33, 0xd258b060, 0x72766564,
];

const SHA256_ADJUSTMENT = 0xc9dc06a7;
const SIGMA0_ADJUSTMENT = 0x059c0b80;
const SIGMA1_ADJUSTMENT = 0x000b92c0;

const INITIAL = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const STATE = [0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a, 0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2];

const BLOCK_CONSTANTS = ROUND_CONSTANTS.map((k, i) => (i === 14 ? SHA256_ADJUSTMENT : k));

const CS64_COEFFICIENTS: [number, number][] = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d], [0x3beb65bc, 0x29514038], [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c], [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da], [0xda79fa60, 0x207cc464], [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167],
];
const CS64_FACTOR = 0x82893933;
const CS64_ADJUSTMENT0 = 0xf2f90b1a;
const CS64_ADJUSTMENT1 = 0x0b1a0000;

const CHROMIUM_VERSION = '143.0.3650.75';
export const SEC_MS_GEC_VERSION = `2-${CHROMIUM_VERSION}`;

const BASE_URL = 'speech.platform.bing.com/consumer/speech/synthesize/readaloud';
const VOICES_URL = `https://${BASE_URL}/voices/list?trustedclienttoken=${TRUSTED_CLIENT_TOKEN}`;

const rotr = (v: number, n: number) => ((v >>> n) | (v << (32 - n))) >>> 0;
const rol16 = (v: number) => {
  v >>>= 0;
  return ((v << 16) | (v >>> 16)) >>> 0;
};
// 消息调度用的 sigma：第三项是逻辑右移（不是循环右移），与 edge-tts 一致
const sigma0 = (v: number) => (((v >>> 7) ^ (v << 25) ^ (v >>> 18) ^ (v << 14) ^ (v >>> 3)) >>> 0);
const sigma1 = (v: number) => (((v >>> 17) ^ (v << 15) ^ (v >>> 19) ^ (v << 13) ^ (v >>> 10)) >>> 0);

function sha256Rounds(state: number[], words: number[], firstRound: number): number[] {
  let a = state[0], b = state[1], c = state[2], d = state[3];
  let e = state[4], f = state[5], g = state[6], h = state[7];
  const K = firstRound === 14 ? BLOCK_CONSTANTS : ROUND_CONSTANTS;
  for (let i = firstRound; i < 64; i++) {
    const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
    const ch = ((e & f) ^ (~e & g)) >>> 0;
    const t1 = (h + S1 + ch + K[i] + words[i]) >>> 0;
    const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
    const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
    const t2 = (S0 + maj) >>> 0;
    h = g; g = f; f = e;
    e = (d + t1) >>> 0;
    d = c; c = b; b = a;
    a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function expandSchedule(words: number[], from: number) {
  for (let i = from; i < 64; i++) {
    words[i] = (sigma1(words[i - 2]) + words[i - 7] + sigma0(words[i - 15]) + words[i - 16]) >>> 0;
  }
}

function sha256Init(salt: Uint8Array): number[] {
  const words = new Array(16).fill(0);
  words[14] = ((salt[0] << 16) | (salt[1] << 8) | salt[2]) >>> 0;
  words[15] = (((salt[3] << 24) | (salt[4] << 16) | (salt[5] << 8) | salt[6]) >>> 0);
  for (let i = 16; i < 30; i++) {
    let value = SCHEDULE[i - 16] >>> 0;
    const s1 = (i === 16 ? (sigma1(words[i - 2]) ^ SIGMA1_ADJUSTMENT) : sigma1(words[i - 2])) >>> 0;
    value = (value + s1) >>> 0;
    if (i >= 21) value = (value + words[i - 7]) >>> 0;
    if (i >= 29) {
      const s0 = (i === 29 ? (sigma0(words[i - 15]) ^ SIGMA0_ADJUSTMENT) : sigma0(words[i - 15])) >>> 0;
      value = (value + s0) >>> 0;
    }
    words[i] = value >>> 0;
  }
  words[30] = (sigma1(words[28]) + words[23] + sigma0(words[15]) + words[14]
    + SHA256_ADJUSTMENT - ROUND_CONSTANTS[14]) >>> 0;
  expandSchedule(words, 31);
  const working = sha256Rounds(STATE, words, 14);
  return INITIAL.map((v, i) => (v + working[i]) >>> 0);
}

function sha256Digest(data: Uint8Array): Uint8Array {
  const length = 57 + data.length;
  const zeroCount = (((55 - length) % 64) + 64) % 64;
  const padded = new Uint8Array(data.length - 7 + 1 + zeroCount + 8);
  let p = 0;
  padded.set(data.subarray(7), p); p += data.length - 7;
  padded[p++] = 0x80;
  p += zeroCount;
  // 位长度远小于 2^53，用普通数字即可（避免 BigInt 需要 ES2020 目标）
  const bits = length * 8;
  for (let i = 7; i >= 0; i--) {
    padded[p++] = Math.floor(bits / Math.pow(2, 8 * i)) % 256;
  }
  let state = sha256Init(data.subarray(0, 7));
  for (let off = 0; off < padded.length; off += 64) {
    const words = new Array(16);
    for (let i = 0; i < 16; i++) {
      words[i] = ((padded[off + i * 4] << 24) | (padded[off + i * 4 + 1] << 16)
        | (padded[off + i * 4 + 2] << 8) | padded[off + i * 4 + 3]) >>> 0;
    }
    expandSchedule(words, 16);
    const working = sha256Rounds(state, words, 0);
    state = state.map((v, i) => (v + working[i]) >>> 0);
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) {
    out[i * 4] = (state[i] >>> 24) & 0xff;
    out[i * 4 + 1] = (state[i] >>> 16) & 0xff;
    out[i * 4 + 2] = (state[i] >>> 8) & 0xff;
    out[i * 4 + 3] = state[i] & 0xff;
  }
  return out;
}

function wordsLe4Even(buf: Uint8Array): number[] {
  // 注意：JS 的 % 可能为负，需先归一化
  const paddedLen = buf.length + (((-buf.length) % 4) + 4) % 4;
  const words: number[] = [];
  for (let i = 0; i < paddedLen; i += 4) {
    const b0 = buf[i] ?? 0, b1 = buf[i + 1] ?? 0, b2 = buf[i + 2] ?? 0, b3 = buf[i + 3] ?? 0;
    words.push((b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) >>> 0);
  }
  if (words.length % 2) words.push(0);
  return words;
}

function cs64Digest(data: Uint8Array, digest: Uint8Array): [number, number] {
  const keyA = (digest[0] | (digest[1] << 8) | (digest[2] << 16) | (digest[3] << 24)) >>> 0;
  const keyB = (digest[4] | (digest[5] << 8) | (digest[6] << 16) | (digest[7] << 24)) >>> 0;
  const ka = (keyA | 1) >>> 0;
  const kb = (keyB | 1) >>> 0;
  const factors = [Math.imul(ka, CS64_FACTOR) >>> 0, Math.imul(kb, CS64_FACTOR) >>> 0];

  const terms: number[] = [];
  const offsets: number[] = [];
  CS64_COEFFICIENTS.forEach(([coeff], index) => {
    terms.push(Math.imul(coeff, factors[index % 2]) >>> 0);
    offsets.push(CS64_COEFFICIENTS[index][1] >>> 0);
  });

  const withZero = new Uint8Array(data.length + 1);
  withZero.set(data, 1);
  wordsLe4Even(withZero).forEach((word, index) => {
    let term = Math.imul(word, index % 2 === 0 ? ka : kb) >>> 0;
    let offset = Math.imul(rol16(word), index % 2 === 0 ? 0xef0569fb : 0xc31713db) >>> 0;
    if (index === 0) {
      term = (term + Math.imul(CS64_ADJUSTMENT0, factors[0])) >>> 0;
      offset = (offset + CS64_ADJUSTMENT1) >>> 0;
    }
    terms.push(term >>> 0);
    offsets.push(offset >>> 0);
  });

  let swapAcc = 0, swapLast = 0, state = 0, acc = 0;
  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i], y = terms[i + 1];
    let t = rol16((offsets[i] + x) >>> 0);
    let q = Math.imul(t, 0x76f50f34) >>> 0;
    swapAcc = (swapAcc + (Math.imul(rol16(q), 0xc3efea97) + q)) >>> 0;
    t = rol16((offsets[i + 1] + y) >>> 0);
    q = Math.imul(t, 0x1881ce3c) >>> 0;
    swapLast = (Math.imul(rol16(q), 0x35bd1ec9) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = (Math.imul(state, ka) + x) >>> 0;
    state = Math.imul(rol16(state), 0xcf98b111) >>> 0;
    state = Math.imul(rol16(state), 0x87085b9f) >>> 0;
    state = Math.imul(rol16(state), 0x12ceb96d) >>> 0;
    state = Math.imul(rol16(state), 0x257e1d83) >>> 0;
    acc = (acc + state) >>> 0;
    let t2 = (Math.imul(state, kb) + y) >>> 0;
    t2 = Math.imul(rol16(t2), 0xa27416f5) >>> 0;
    t2 = Math.imul(rol16(t2), 0xd38396ff) >>> 0;
    state = Math.imul(rol16(Math.imul(rol16(t2), 0x7c932b89) >>> 0), 0xbfa49f69) >>> 0;
    acc = (acc + state) >>> 0;
  }
  return [(swapLast ^ state) >>> 0, (swapAcc ^ acc) >>> 0];
}

function tokenHash(data: Uint8Array): { cs64: string; sha256: string } {
  const digest = sha256Digest(data);
  const [w1, w2] = cs64Digest(data, digest);
  // struct.pack("<II", w1, w2) 为小端字节序
  const leHex = (w: number) => {
    const v = w >>> 0;
    return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]
      .map((b) => b.toString(16).padStart(2, '0')).join('');
  };
  const cs64 = (leHex(w1) + leHex(w2)).toUpperCase();
  let sha = '';
  for (const b of digest) sha += b.toString(16).padStart(2, '0');
  return { cs64, sha256: sha.toUpperCase() };
}

/** 生成 Sec-MS-GEC v2 令牌（与 edge-tts 7.4.2 输出逐字节一致） */
export function generateSecMsGec(unixTimestamp: number = Date.now() / 1000): string {
  let ticks = unixTimestamp + WIN_EPOCH;
  ticks = ticks - (ticks % 300);
  ticks = ticks * (S_TO_NS / 100);
  const str = `${ticks.toFixed(0)}${TRUSTED_CLIENT_TOKEN}`;
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i) & 0xff;
  const { cs64, sha256 } = tokenHash(bytes);
  return `${cs64}-${sha256}`;
}

/* ------------------------------------------------------------------ */
/* 音色                                                                  */
/* ------------------------------------------------------------------ */

export interface EdgeVoice {
  ShortName: string;
  Name: string;
  Gender: string;
  Locale: string;
  LocaleName: string;
  FriendlyName: string;
  VoiceTag?: { ContentCategories?: string[]; VoicePersonalities?: string[] };
}

/** 常用中文音色的中文别名（与原站体验一致） */
const VOICE_ALIAS: Record<string, string> = {
  'zh-CN-XiaoxiaoNeural': '晓晓',
  'zh-CN-XiaoyiNeural': '晓伊',
  'zh-CN-YunjianNeural': '云健',
  'zh-CN-YunxiNeural': '云希',
  'zh-CN-YunxiaNeural': '云夏',
  'zh-CN-YunyangNeural': '云阳',
  'zh-CN-liaoning-XiaobeiNeural': '晓北',
  'zh-CN-shaanxi-XiaoniNeural': '晓妮',
  'zh-HK-HiuGaaiNeural': '曉佳',
  'zh-HK-HiuMaanNeural': '曉曼',
  'zh-HK-WanLungNeural': '雲龍',
  'zh-TW-HsiaoChenNeural': '曉臻',
  'zh-TW-HsiaoYuNeural': '曉雨',
  'zh-TW-YunJheNeural': '雲哲',
};

/** 人格标签中文化 */
const PERSONALITY_CN: Record<string, string> = {
  Friendly: '亲和', Positive: '积极', Warm: '温暖', Lively: '活泼', Passion: '激情',
  Sunshine: '阳光', Cute: '可爱', Professional: '专业', Reliable: '可靠',
  Humorous: '幽默', Bright: '明亮', Expressive: '富表现力', Caring: '关怀',
  Pleasant: '愉悦', Confident: '自信', Authentic: '自然', Honest: '真诚',
  Cheerful: '欢快', Clear: '清晰', Conversational: ' conversational', Approachable: '平易',
  Casual: '随意', Sincere: '真挚', Authority: '权威', Rational: '理性',
  Considerate: '体贴', Comfort: '舒适',
};

/** 展示用名：中文别名优先 */
export function voiceName(v: EdgeVoice): string {
  const alias = VOICE_ALIAS[v.ShortName];
  if (alias) return alias;
  return v.FriendlyName.replace(/^Microsoft\s+/, '').replace(/\s+Online.*$/, '').trim();
}

export function voiceLabel(v: EdgeVoice): string {
  const gender = v.Gender === 'Female' ? '女' : '男';
  const tags = (v.VoiceTag?.VoicePersonalities || [])
    .map((p) => PERSONALITY_CN[p] || p)
    .slice(0, 2);
  return tags.length ? `${voiceName(v)} · ${gender} · ${tags.join('·')}` : `${voiceName(v)} · ${gender}`;
}

/** 卡片副标题：性别 + 人格 */
export function voiceMeta(v: EdgeVoice): string {
  const gender = v.Gender === 'Female' ? '女' : '男';
  const tags = (v.VoiceTag?.VoicePersonalities || [])
    .map((p) => PERSONALITY_CN[p] || p)
    .slice(0, 2)
    .join('·');
  return tags ? `${gender} · ${tags}` : gender;
}

let voiceCache: EdgeVoice[] | null = null;

/** 拉取微软公开音色列表（该接口允许跨域） */
export async function fetchVoices(): Promise<EdgeVoice[]> {
  if (voiceCache) return voiceCache;
  const res = await fetch(VOICES_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`音色列表获取失败（${res.status}）`);
  const json = (await res.json()) as EdgeVoice[];
  voiceCache = json;
  return json;
}

/* ------------------------------------------------------------------ */
/* 合成                                                                  */
/* ------------------------------------------------------------------ */

export interface SynthOptions {
  text: string;
  voice: string;
  /** 语速倍率，1 为正常 */
  speed?: number;
  /** 音调倍率，1 为正常 */
  pitch?: number;
  /** 音色语种，用于 xml:lang */
  locale?: string;
}

/**
 * 情绪预设。
 * 微软 Edge 朗读接口只接受 `speak > voice > prosody` 这一种 SSML 结构，
 * `mstts:express-as`（微软官方的情感风格标签）会被服务端判定为 "SSML is invalid"，
 * 因此这里用 prosody 的音调/语速组合来近似表达情绪 —— 合成结果真实可听。
 */
export interface EmotionPreset {
  id: string;
  label: string;
  speed: number;
  pitch: number;
}

export const EMOTION_PRESETS: EmotionPreset[] = [
  { id: 'general', label: '通常', speed: 1, pitch: 1 },
  { id: 'narration', label: '旁白讲述', speed: 0.98, pitch: 1 },
  { id: 'cheerful', label: '欢快', speed: 1.12, pitch: 1.1 },
  { id: 'affectionate', label: '温暖亲切', speed: 0.95, pitch: 1.03 },
  { id: 'calm', label: '沉着冷静', speed: 0.92, pitch: 0.96 },
  { id: 'gentle', label: '礼貌和善', speed: 0.95, pitch: 1.02 },
  { id: 'serious', label: '严肃', speed: 0.95, pitch: 0.93 },
  { id: 'angry', label: '生气', speed: 1.15, pitch: 1.12 },
  { id: 'fearful', label: '紧张', speed: 1.1, pitch: 1.08 },
  { id: 'sad', label: '悲伤', speed: 0.88, pitch: 0.9 },
  { id: 'depressed', label: '忧郁沮丧', speed: 0.85, pitch: 0.87 },
  { id: 'disgruntled', label: '抱怨轻蔑', speed: 0.95, pitch: 0.94 },
  { id: 'embarrassed', label: '犹豫', speed: 0.95, pitch: 1.05 },
  { id: 'whispering', label: '轻声耳语', speed: 0.9, pitch: 0.95 },
  { id: 'newscast', label: '新闻播报', speed: 1.05, pitch: 0.97 },
  { id: 'documentary', label: '纪录片', speed: 0.94, pitch: 0.96 },
  { id: 'lyrical', label: '抒情', speed: 0.9, pitch: 1.02 },
  { id: 'chat', label: '轻松闲聊', speed: 1.05, pitch: 1.03 },
  { id: 'service', label: '客服口吻', speed: 1.02, pitch: 1.05 },
];

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** crypto.randomUUID 仅在安全上下文可用，这里做兜底 */
function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16));
}

export function buildSsml(opts: SynthOptions): string {
  const speed = opts.speed ?? 1;
  const pitch = opts.pitch ?? 1;
  const rate = `${Math.round((speed - 1) * 100)}%`;
  const pitchHz = `${Math.round((pitch - 1) * 50)}Hz`;
  const locale = opts.locale || 'zh-CN';
  const inner = `<prosody pitch="${pitchHz}" rate="${rate}" volume="+0%">${escapeXml(opts.text)}</prosody>`;
  // 注意：不要加 mstts:express-as —— 服务端只接受 speak > voice > prosody
  return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${locale}'>`
    + `<voice name='${opts.voice}'>${inner}</voice></speak>`;
}

/**
 * 可选的 WebSocket 代理地址（Cloudflare Worker）。
 * 配置后，非 Edge 浏览器会改走代理，由代理在出站时替换成 Edge 的 User-Agent。
 * 留空则所有浏览器都直连（仅 Edge 可用）。
 */
const PROXY = (process.env.NEXT_PUBLIC_TTS_PROXY || '').trim();

export function hasTtsProxy(): boolean {
  return !!PROXY;
}

/** 构造上游合成地址 */
function upstreamUrl(): string {
  const qs = new URLSearchParams({
    TrustedClientToken: TRUSTED_CLIENT_TOKEN,
    ConnectionId: uuid(),
    'Sec-MS-GEC': generateSecMsGec(),
    'Sec-MS-GEC-Version': SEC_MS_GEC_VERSION,
  });
  return `https://${BASE_URL}/edge/v1?${qs.toString()}`;
}

/** 最终连接的 WebSocket 地址：Edge 直连，其它浏览器优先走代理 */
export function synthesisWsUrl(): string {
  const upstream = upstreamUrl();
  if (isEdgeBrowser() || !PROXY) {
    return upstream.replace(/^https:/, 'wss:');
  }
  // http:// 代理用 ws://，https:// 代理用 wss://
  const scheme = /^http:\/\//i.test(PROXY) ? 'ws' : 'wss';
  const host = PROXY.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  return `${scheme}://${host}/?target=${encodeURIComponent(upstream)}`;
}

/** 通过 Edge TTS WebSocket 合成语音，返回 MP3 Blob */
export function synthesize(opts: SynthOptions): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = synthesisWsUrl();

    const ws = new WebSocket(url);
    // 浏览器默认以 Blob 形式投递二进制帧，必须显式改为 ArrayBuffer 才能取到音频负载
    ws.binaryType = 'arraybuffer';
    const parts: Uint8Array[] = [];
    let settled = false;
    let gotAudio = false;

    const fail = (msg: string) => {
      if (settled) return;
      settled = true;
      try { ws.close(); } catch { /* ignore */ }
      reject(new Error(msg));
    };

    const timer = window.setTimeout(() => fail('合成超时，请稍后重试'), 30000);

    ws.onopen = () => {
      const ts = new Date().toString();
      ws.send(`X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n`
        + '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},'
        + '"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}');
      ws.send(`X-RequestId:${uuid()}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n`
        + buildSsml(opts));
    };

    ws.onmessage = (ev: MessageEvent) => {
      if (typeof ev.data === 'string') {
        // 服务端错误帧（含 error 字段）
        if (ev.data.includes('"error"')) {
          const m = ev.data.match(/"message"\s*:\s*"([^"]+)"/);
          fail(m ? `语音服务返回错误：${m[1]}` : '语音服务返回错误，请更换配音角色后重试');
          return;
        }
        if (ev.data.includes('Path:turn.end')) {
          window.clearTimeout(timer);
          if (settled) return;
          settled = true;
          if (!gotAudio) {
            try { ws.close(); } catch { /* ignore */ }
            reject(new Error('服务端未返回音频数据'));
            return;
          }
          const merged = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
          let off = 0;
          for (const p of parts) { merged.set(p, off); off += p.length; }
          resolve(new Blob([merged], { type: 'audio/mpeg' }));
        }
        return;
      }
      // 二进制帧：2 字节大端头长度 + 头文本 + 音频负载
      const handleBinary = (raw: ArrayBuffer) => {
        const buf = new Uint8Array(raw);
        if (buf.length < 2) return;
        const hlen = (buf[0] << 8) | buf[1];
        const header = new TextDecoder('utf-8').decode(buf.subarray(2, 2 + hlen));
        if (!header.includes('Path:audio')) return;
        const payload = buf.subarray(2 + hlen);
        if (payload.length) {
          gotAudio = true;
          parts.push(new Uint8Array(payload));
        }
      };
      if (ev.data instanceof ArrayBuffer) {
        handleBinary(ev.data);
      } else if (typeof Blob !== 'undefined' && ev.data instanceof Blob) {
        // 兜底：binaryType 未生效时以 Blob 投递
        ev.data.arrayBuffer().then(handleBinary).catch(() => undefined);
      }
    };

    ws.onerror = () => fail(connectionErrorHint());
    ws.onclose = () => {
      window.clearTimeout(timer);
      if (!settled) fail('语音服务连接被中断');
    };
  });
}

/** 连接失败时的用户提示：区分「浏览器不支持」和「服务暂时不可用」 */
function connectionErrorHint(): string {
  if (isEdgeBrowser() || hasTtsProxy()) return '连接语音服务失败，请稍后重试';
  return '当前浏览器无法连接语音服务（微软会校验浏览器标识），请改用 Microsoft Edge 打开本页';
}

/**
 * 服务端要求请求头 User-Agent 同时包含 "Mozilla/" 与 "Edg"（不区分大小写），
 * 浏览器无法伪造，因此该工具只在 Edge 浏览器中可用。
 */
export function isEdgeBrowser(): boolean {
  if (typeof navigator === 'undefined') return true;
  return /edg/i.test(navigator.userAgent);
}
