'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Save, Download, Brush, Ruler, Timer } from 'lucide-react';

export type FunKind =
  | 'random' | 'game2048' | 'countdown' | 'ruler' | 'whiteboard' | 'marquee'
  | 'habit' | 'note' | 'award' | 'quiz' | 'math' | 'template' | 'emoji'
  | 'fireword' | 'adcheck' | 'idphoto';

export interface FunConfig {
  kind: FunKind;
  title?: string;
  intro?: string;
  /** random / quiz / template 的数据池 */
  items?: string[];
  /** template 内容模板，{{name}} 占位 */
  template?: string;
  /** quiz 的字段说明 */
  fields?: { key: string; label: string; type?: 'text' | 'number' | 'select'; options?: string[] }[];
}

const FOOD = ['火锅', '烧烤', '麻辣烫', '沙县小吃', '兰州拉面', '黄焖鸡米饭', '炸鸡汉堡', '日料寿司', '烤肉拌饭', '螺蛳粉', '肠粉', '煎饼果子', '螺蛳粉', '冒菜', '铁板烧', '酸菜鱼', '炒饭', '盖浇饭'];
const ANSWERS = ['是', '不是', '当然', '也许', '先试试看', '现在就去', '再等等', '交给运气吧', '值得一试'];
const TRUTH = ['说一件你最近最开心的事', '你最想去的一个地方是哪里', '你手机里最常用的三个 App 是什么', '你做过最后悔的事是什么', '你最欣赏在场的哪个人，为什么', '如果只能保留一个爱好你会选什么'];
const DARING = ['模仿在场的一个人说话 30 秒', '做 10 个俯卧撑', '给大家表演一个才艺', '大声说出你的座右铭', '用最夸张的语气念一段广告词', '和右边的人交换一个秘密', '即兴唱一首歌'];
const MARTIAL = [
  { name: '郭靖', desc: '憨厚正直，重情重义，射术无双', type: '刚正憨厚' },
  { name: '杨过', desc: '机敏通透，痴情偏执，剑意凛然', type: '智慧锋锐' },
  { name: '令狐冲', desc: '洒脱不羁，笑傲江湖', type: '自由洒脱' },
  { name: '张无忌', desc: '宽厚仁义，优柔果断', type: '侠义担当' },
  { name: '黄蓉', desc: '聪慧无双，多才多艺', type: '才智双全' },
  { name: '小龙女', desc: '清冷寡言，至情至性', type: '清冷深情' },
  { name: '乔峰', desc: '义薄云天，豪气干云', type: '豪迈刚烈' },
  { name: '段誉', desc: '痴情专一，书生气质', type: '文质彬彬' },
  { name: '林平之', desc: '隐忍偏执，命运多舛', type: '隐忍执着' },
  { name: '东方不败', desc: '刚柔并济，野心勃勃', type: '果决狠厉' },
];
const HISTORY = [
  { year: '1969', text: '阿波罗 11 号首次载人登月' },
  { year: '1991', text: '万维网（WWW）向公众开放' },
  { year: '1949', text: '中华人民共和国成立' },
  { year: '1978', text: '中国改革开放正式开启' },
  { year: '1983', text: 'TCP/IP 成为 ARPANET 的标准协议' },
  { year: '2007', text: '第一代 iPhone 发布，智能手机时代开启' },
  { year: '1998', text: 'Google 公司成立' },
  { year: '1991', text: 'Linux 内核首个版本发布' },
  { year: '1989', text: '万维网创始人提出「信息高速公路」构想' },
  { year: '2020', text: '嫦娥五号完成月球采样返回' },
];
const EMOJIS = ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '😘', '😗', '😚', '😙', '😋', '😛', '🤪', '😝', '🤔', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤯', '😳', '🥵', '🥶', '😱', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕'];
const AD_WORDS = ['最好', '第一', '国家级', '最高级', '最佳', '顶级', '独家', '第一品牌', '销量第一', '纯天然', '无副作用', '绝对', '永久', '100%有效', '包治', '特效', '零风险', '稳赚', '保证收益', '免费领取', '点击立即', '限时抢购', '内部消息', '国家认证', '世界领先', '独家秘方'];

const FIRE_MAP: Record<string, string> = {
  你: '伱', 我: '莪', 的: '嘚', 是: '湜', 爱: '愛', 了: '孒', 在: '茬', 有: '洧',
  不: '芣', 很: '佷', 好: '恏', 天: '夭', 地: '池', 人: '亾', 他: '彵',
  吗: '嗎', 什: '湜', 么: '乜', 可: '夲', 以: '以', 现: '현', 们: '们',
  知: '矢', 道: '道', 会: '會', 时: '莳', 间: '閒', 说: '説', 想: '缃',
};

function fire(text: string): string {
  let out = '';
  for (const ch of text) out += FIRE_MAP[ch] ?? ch;
  return out;
}

export default function FunTool({ config }: { config: FunConfig }) {
  switch (config.kind) {
    case 'game2048': return <Game2048 />;
    case 'countdown': return <Countdown />;
    case 'ruler': return <RulerTool />;
    case 'whiteboard': return <Whiteboard />;
    case 'marquee': return <Marquee />;
    case 'habit': return <HabitCard />;
    case 'note': return <NotePad />;
    case 'award': return <Award />;
    case 'math': return <MathQuiz />;
    case 'emoji': return <EmojiPicker />;
    case 'fireword': return <FireWord />;
    case 'adcheck': return <AdCheck />;
    case 'template': return <TemplateTool config={config} />;
    case 'quiz': return <QuizTool config={config} />;
    case 'random':
    default: return <RandomTool config={config} />;
  }
}

function RandomTool({ config }: { config: FunConfig }) {
  const [value, setValue] = useState('');
  const items = config.items || FOOD;
  const roll = () => setValue(items[Math.floor(Math.random() * items.length)]);
  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      <div style={{ minHeight: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700, color: 'var(--primary)', textAlign: 'center' }}>
        {value || '点击下方按钮随机抽取'}
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={roll}><Play size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />随机抽一个</button>
        <button className="btn" onClick={() => setValue('')}>清空</button>
      </div>
      <p className="hint">共 {items.length} 个候选，浏览器本地随机。</p>
    </div>
  );
}

function Game2048() {
  const SIZE = 4;
  const [grid, setGrid] = useState<number[][]>(() => {
    const g = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    spawn(g); spawn(g);
    return g;
  });
  const [score, setScore] = useState(0);

  function spawn(g: number[][]) {
    const empty: [number, number][] = [];
    g.forEach((row, r) => row.forEach((v, c) => { if (!v) empty.push([r, c]); }));
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    g[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  const slide = (dir: 'left' | 'right' | 'up' | 'down') => {
    const g = grid.map((row) => [...row]);
    let gained = 0;
    const compress = (line: number[]) => {
      const arr = line.filter((v) => v);
      const out: number[] = [];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] === arr[i + 1]) { out.push(arr[i] * 2); gained += arr[i] * 2; i++; }
        else out.push(arr[i]);
      }
      while (out.length < SIZE) out.push(0);
      return out;
    };
    for (let i = 0; i < SIZE; i++) {
      let line: number[] = [];
      for (let j = 0; j < SIZE; j++) {
        line.push(dir === 'left' || dir === 'right' ? g[i][j] : g[j][i]);
      }
      if (dir === 'right' || dir === 'down') line.reverse();
      line = compress(line);
      if (dir === 'right' || dir === 'down') line.reverse();
      for (let j = 0; j < SIZE; j++) {
        if (dir === 'left' || dir === 'right') g[i][j] = line[j];
        else g[j][i] = line[j];
      }
    }
    spawn(g);
    setGrid(g);
    setScore((s) => s + gained);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      };
      if (map[e.key]) { e.preventDefault(); slide(map[e.key]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="tool-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ fontWeight: 700 }}>得分：{score}</div>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => { const g = Array.from({ length: SIZE }, () => Array(SIZE).fill(0)); spawn(g); spawn(g); setGrid(g); setScore(0); }}>重新开始</button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 1fr)`, gap: 6, maxWidth: 360 }}>
        {grid.flatMap((row, r) => row.map((v, c) => (
          <div key={`${r}-${c}`} style={{
            height: 76, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: v > 512 ? 18 : 24,
            background: v === 0 ? 'rgba(148,163,184,.14)' : ['#eee', '#f9f0dc', '#fbe0c8', '#f6cf9f', '#eecf9f', '#e6c1f4', '#d3c2f0', '#c6d9f7', '#bcd9f2', '#a9d9f6'][Math.min(9, Math.floor(Math.log2(v || 1)))],
            color: v > 4 ? '#1f2937' : '#334155',
          }}>{v || ''}</div>
        )))}
      </div>
      <p className="hint">用方向键（← ↑ → ↓）移动方块，相同数字合并，得分越高。</p>
    </div>
  );
}

function Countdown() {
  const [target, setTarget] = useState('');
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const diff = Math.floor((new Date(target).getTime() - Date.now()) / 1000);
      setLeft(Math.max(0, diff));
      if (diff <= 0) setRunning(false);
    }, 1000);
    return () => clearInterval(t);
  }, [running, target]);
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  return (
    <div className="tool-panel">
      <label className="panel-label">目标时间</label>
      <input className="field" type="datetime-local" value={target} onChange={(e) => setTarget(e.target.value)} />
      <div style={{ fontSize: 46, fontWeight: 800, textAlign: 'center', margin: '16px 0', fontVariantNumeric: 'tabular-nums' }}>
        {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => setRunning(true)} disabled={!target}><Timer size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />开始倒计时</button>
        <button className="btn" onClick={() => setRunning(false)}>暂停</button>
        <button className="btn" onClick={() => { setRunning(false); setLeft(0); }}><RotateCcw size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />重置</button>
      </div>
    </div>
  );
}

function RulerTool() {
  const [px, setPx] = useState(0);
  const [show, setShow] = useState(false);
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>开启后按住鼠标拖动即可测量屏幕像素距离。</p>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => setShow(true)}><Ruler size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />开始测量</button>
        <button className="btn" onClick={() => setShow(false)}>关闭</button>
      </div>
      {show && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 9999, cursor: 'crosshair', background: 'rgba(15,23,42,.35)' }}
          onMouseMove={(e) => setPx(Math.max(0, e.clientX))}
          onClick={() => setShow(false)}
        >
          <div style={{ position: 'absolute', top: 8, left: 8, background: '#fff', padding: '8px 12px', borderRadius: 8, fontWeight: 700 }}>
            X: {px}px　·　按 Esc 或点击空白处退出
          </div>
          <div style={{ position: 'absolute', top: 0, left: px, width: 1, height: '100%', background: '#f97316' }} />
        </div>
      )}
    </div>
  );
}

function Whiteboard() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState('#4f46e5');
  const [width, setWidth] = useState(3);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * dpr;
    c.height = c.offsetHeight * dpr;
    const ctx = c.getContext('2d');
    ctx?.scale(dpr, dpr);
    if (ctx) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.offsetWidth, c.offsetHeight); }
  }, []);

  const pos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.MouseEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    const p = pos(e);
    ctx?.beginPath();
    ctx?.moveTo(p.x, p.y);
  };
  const move = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    const p = pos(e);
    if (ctx) { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = 'round'; }
    ctx?.lineTo(p.x, p.y);
    ctx?.stroke();
  };
  const up = () => { drawing.current = false; };
  const clear = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
  };
  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'whiteboard.png';
      a.click();
    });
  };

  return (
    <div className="tool-panel">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 44, height: 30 }} />
        <label style={{ fontSize: 13 }}>笔宽
          <input type="range" min={1} max={24} value={width} onChange={(e) => setWidth(Number(e.target.value))} style={{ marginLeft: 8, verticalAlign: 'middle' }} />
        </label>
        <button className="btn" onClick={clear}>清空</button>
        <button className="btn btn-primary" onClick={download}><Download size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />下载 PNG</button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={down}
        onMouseMove={move}
        onMouseUp={up}
        onMouseLeave={up}
        style={{ width: '100%', height: 420, border: '1px solid rgba(0,0,0,.12)', borderRadius: 10, background: '#fff', cursor: 'crosshair', touchAction: 'none' }}
      />
      <p className="hint"><Brush size={13} style={{ verticalAlign: '-2px' }} /> 在画布上按住鼠标左键即可书写。</p>
    </div>
  );
}

function Marquee() {
  const [text, setText] = useState('欢迎来到工具集市');
  const [speed, setSpeed] = useState(10);
  const [color, setColor] = useState('#f97316');
  const [bg, setBg] = useState('#0f172a');
  const [fontSize, setFontSize] = useState(28);
  return (
    <div className="tool-panel">
      <label className="panel-label">滚动内容</label>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '10px 0' }}>
        <label style={{ fontSize: 13 }}>速度 {speed}
          <input type="range" min={2} max={40} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} style={{ marginLeft: 8, verticalAlign: 'middle' }} />
        </label>
        <label style={{ fontSize: 13 }}>字号 {fontSize}
          <input type="range" min={12} max={72} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} style={{ marginLeft: 8, verticalAlign: 'middle' }} />
        </label>
        <label style={{ fontSize: 13 }}>文字色 <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 44, verticalAlign: 'middle' }} /></label>
        <label style={{ fontSize: 13 }}>背景色 <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ width: 44, verticalAlign: 'middle' }} /></label>
      </div>
      <div style={{ overflow: 'hidden', background: bg, borderRadius: 10, padding: '12px 0' }}>
        <div style={{ whiteSpace: 'nowrap', display: 'inline-block', animation: `marquee ${speed}s linear infinite`, fontSize, color, fontWeight: 700, paddingLeft: '100%' }}>
          {text}　　{text}　　{text}
        </div>
      </div>
      <style>{`@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-100%); } }`}</style>
      <p className="hint">LED 跑马灯效果预览，可直接用于大屏展示。</p>
    </div>
  );
}

function HabitCard() {
  const [habits, setHabits] = useState<string[]>(['早起', '阅读 30 分钟', '运动', '不熬夜']);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [input, setInput] = useState('');
  const toggle = (h: string) => setChecked((c) => ({ ...c, [h]: !c[h] }));
  const done = habits.filter((h) => checked[h]).length;
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>习惯打卡卡：勾选每日坚持的习惯，完成情况保存在本机浏览器。</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="新增习惯，例如 冥想 10 分钟" onKeyDown={(e) => { if (e.key === 'Enter' && input.trim()) { setHabits((h) => [...h, input.trim()]); setInput(''); } }} />
        <button className="btn btn-primary" onClick={() => { if (input.trim()) { setHabits((h) => [...h, input.trim()]); setInput(''); } }}>添加</button>
      </div>
      {habits.map((h) => (
        <label key={h} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid rgba(0,0,0,.08)', borderRadius: 8, marginBottom: 6, cursor: 'pointer' }}>
          <input type="checkbox" checked={!!checked[h]} onChange={() => toggle(h)} />
          <span style={{ textDecoration: checked[h] ? 'line-through' : 'none', color: checked[h] ? 'var(--muted)' : 'inherit' }}>{h}</span>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)' }}>删除</span>
          <button className="btn" onClick={(e) => { e.preventDefault(); setHabits((x) => x.filter((y) => y !== h)); }}>×</button>
        </label>
      ))}
      <div style={{ marginTop: 8, fontWeight: 700 }}>今日完成：{done} / {habits.length}（{habits.length ? Math.round((done / habits.length) * 100) : 0}%）</div>
    </div>
  );
}

function NotePad() {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  useEffect(() => {
    try {
      const v = localStorage.getItem('toolbox-note');
      if (v) { setText(v); setSaved(v); }
    } catch { /* ignore */ }
  }, []);
  const save = () => {
    try { localStorage.setItem('toolbox-note', text); } catch { /* ignore */ }
    setSaved(text);
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>简易笔记：内容保存在本机浏览器，刷新不丢失。</p>
      <textarea className="field" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 260, fontFamily: 'inherit', lineHeight: 1.7 }} placeholder="在这里记录…" />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={save}><Save size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />保存笔记</button>
        <button className="btn" onClick={() => { setText(''); setSaved(''); try { localStorage.removeItem('toolbox-note'); } catch { /* ignore */ } }}>清空</button>
      </div>
      {saved && <p className="status-line status-ok">已保存（{saved.length} 字）</p>}
    </div>
  );
}

function Award() {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('优秀员工');
  const [org, setOrg] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const draw = () => {
    const c = canvasRef.current;
    if (!c) return;
    const w = 800, h = 560;
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c8a24a';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    ctx.fillStyle = '#b8891f';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Songti SC", SimSun, serif';
    ctx.fillText('荣 誉 证 书', w / 2, 130);
    ctx.fillStyle = '#333';
    ctx.font = '26px "Songti SC", SimSun, serif';
    ctx.fillText('兹证明', w / 2, 210);
    ctx.font = 'bold 40px "Songti SC", SimSun, serif';
    ctx.fillStyle = '#c0392b';
    ctx.fillText(name || '（姓名）', w / 2, 275);
    ctx.fillStyle = '#333';
    ctx.font = '26px "Songti SC", SimSun, serif';
    ctx.fillText(`在本次工作中表现优异，授予「${title || '荣誉称号'}」称号。`, w / 2, 340);
    ctx.font = '22px "Songti SC", SimSun, serif';
    ctx.fillText(org || '（颁发单位）', w / 2, 400);
    ctx.fillText(date, w / 2, 450);
    ctx.textAlign = 'right';
    ctx.fillText(date, w - 90, 490);
  };

  useEffect(() => { draw(); });

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'award.png';
      a.click();
    });
  };

  return (
    <div className="tool-panel">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <label className="calc-field"><span className="calc-field-label">姓名</span><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="calc-field"><span className="calc-field-label">荣誉称号</span><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="calc-field"><span className="calc-field-label">颁发单位</span><input className="field" value={org} onChange={(e) => setOrg(e.target.value)} /></label>
        <label className="calc-field"><span className="calc-field-label">日期</span><input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      <canvas ref={canvasRef} style={{ maxWidth: '100%', marginTop: 12, borderRadius: 8, border: '1px solid rgba(0,0,0,.1)' }} />
      <div className="btn-row"><button className="btn btn-primary" onClick={download}><Download size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />下载奖状 PNG</button></div>
    </div>
  );
}

function MathQuiz() {
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(20);
  const [count, setCount] = useState(10);
  const [ops, setOps] = useState('+-');
  const [problems, setProblems] = useState<{ q: string; a: number }[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const gen = () => {
    const list: { q: string; a: number }[] = [];
    for (let i = 0; i < count; i++) {
      const a = Math.floor(Math.random() * (max - min + 1)) + min;
      const b = Math.floor(Math.random() * (max - min + 1)) + min;
      const op = ops[Math.floor(Math.random() * ops.length)];
      list.push(op === '+' ? { q: `${a} + ${b}`, a: a + b } : op === '-' ? { q: `${a} - ${b}`, a: a - b } : { q: `${a} × ${b}`, a: a * b });
    }
    setProblems(list);
    setAnswers({});
    setChecked(false);
  };

  const right = problems.filter((p, i) => Number(answers[i]) === p.a).length;

  return (
    <div className="tool-panel">
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label className="calc-field"><span className="calc-field-label">最小数</span><input className="field" type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} /></label>
        <label className="calc-field"><span className="calc-field-label">最大数</span><input className="field" type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} /></label>
        <label className="calc-field"><span className="calc-field-label">题目数量</span><input className="field" type="number" value={count} onChange={(e) => setCount(Number(e.target.value))} /></label>
        <label className="calc-field"><span className="calc-field-label">运算符（+ - ×）</span><input className="field" value={ops} onChange={(e) => setOps(e.target.value)} /></label>
        <button className="btn btn-primary" onClick={gen}>生成题目</button>
      </div>
      {problems.length > 0 && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, marginTop: 12 }}>
            {problems.map((p, i) => (
              <label key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontFamily: 'monospace' }}>{p.q} =</span>
                <input className="field" value={answers[i] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} style={{ width: 76 }} />
                {checked && <span style={{ color: Number(answers[i]) === p.a ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{Number(answers[i]) === p.a ? '✓' : `(${p.a})`}</span>}
              </label>
            ))}
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={() => setChecked(true)}>批改</button>
            <button className="btn" onClick={gen}>换一批</button>
          </div>
          {checked && <div className="status-line status-ok">答对 {right} / {problems.length} 题，正确率 {Math.round((right / problems.length) * 100)}%</div>}
        </>
      )}
    </div>
  );
}

function EmojiPicker() {
  const [copied, setCopied] = useState('');
  const copy = (e: string) => {
    navigator.clipboard.writeText(e);
    setCopied(e);
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>点击表情即可复制到剪贴板。</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(48px, 1fr))', gap: 6 }}>
        {EMOJIS.map((e, i) => (
          <button key={i} onClick={() => copy(e)} style={{ fontSize: 24, padding: 6, borderRadius: 8, border: '1px solid rgba(0,0,0,.08)', background: copied === e ? '#eef2ff' : '#fff', cursor: 'pointer' }}>{e}</button>
        ))}
      </div>
      {copied && <p className="status-line status-ok">已复制：{copied}</p>}
    </div>
  );
}

function FireWord() {
  const [text, setText] = useState('');
  const out = useMemo(() => fire(text), [text]);
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>火星文转换：把常用汉字替换成形近字，纯本地处理。</p>
      <label className="panel-label">原文</label>
      <textarea className="field" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 120 }} />
      <label className="panel-label">火星文</label>
      <textarea className="field" value={out} readOnly style={{ minHeight: 120, fontFamily: 'inherit' }} />
      <div className="btn-row"><button className="btn btn-primary" onClick={() => navigator.clipboard.writeText(out)} disabled={!out}>复制火星文</button></div>
    </div>
  );
}

function AdCheck() {
  const [text, setText] = useState('');
  const hits = useMemo(() => {
    const list: string[] = [];
    for (const w of AD_WORDS) if (text.includes(w)) list.push(w);
    return list;
  }, [text]);
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>广告词检测：检查文案中是否含《广告法》敏感的极限词与违规表述。</p>
      <label className="panel-label">待检测文案</label>
      <textarea className="field" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 160 }} placeholder="粘贴商品文案、广告语等" />
      {text && (
        hits.length ? (
          <div className="status-line" style={{ background: '#fef2f2', color: '#b91c1c', padding: '8px 12px', borderRadius: 8 }}>
            发现 {hits.length} 个敏感词：{hits.join('、')}
          </div>
        ) : (
          <div className="status-line status-ok">未发现明显违规词，建议结合平台规则再核对。</div>
        )
      )}
    </div>
  );
}

function TemplateTool({ config }: { config: FunConfig }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = config.fields || [];
  const body = (config.template || '').replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? '');
  const download = () => {
    const blob = new Blob([`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>${values['title'] || '文档'}</title><style>body{font-family:"Songti SC",SimSun,serif;max-width:760px;margin:40px auto;line-height:2;font-size:16px;padding:0 20px}h1{text-align:center;font-size:26px}p{margin:10px 0}@media print{body{margin:0}}</style></head><body>${body.replace(/\n/g, '<br/>')}</body></html>`], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${values['title'] || 'template'}.html`;
    a.click();
  };
  return (
    <div className="tool-panel">
      <p className="hint" style={{ marginTop: 0 }}>填写下面的字段即可生成可打印的文档（导出为 HTML 后可在 Word / WPS 中打开或直接打印）。</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
        {fields.map((f) => (
          <label key={f.key} className="calc-field">
            <span className="calc-field-label">{f.label}</span>
            {f.type === 'select' ? (
              <select className="field" value={values[f.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}>
                {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input className="field" value={values[f.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} />
            )}
          </label>
        ))}
      </div>
      <label className="panel-label">预览</label>
      <div style={{ border: '1px solid rgba(0,0,0,.1)', borderRadius: 8, padding: 18, background: '#fffdf8', whiteSpace: 'pre-wrap', fontFamily: '"Songti SC", SimSun, serif', lineHeight: 1.9 }}>
        {body || '（填写字段后显示内容）'}
      </div>
      <div className="btn-row"><button className="btn btn-primary" onClick={download} disabled={!Object.keys(values).length}><Download size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />导出文档</button></div>
    </div>
  );
}

function QuizTool({ config }: { config: FunConfig }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState('');
  const items = config.items || [];
  const fields = config.fields || [];
  const pick = () => {
    const item = items[Math.floor(Math.random() * items.length)];
    const m = item.match(/^(.+?)｜(.*)$/);
    setResult(m ? m[2] : item);
    if (m) setValues((v) => ({ ...v, [fields[0]?.key || 'name']: m[1] }));
  };
  return (
    <div className="tool-panel">
      {config.intro && <p className="hint" style={{ marginTop: 0 }}>{config.intro}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        {fields.map((f) => (
          <label key={f.key} className="calc-field">
            <span className="calc-field-label">{f.label}</span>
            {f.type === 'select' ? (
              <select className="field" value={values[f.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}>
                {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input className="field" value={values[f.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} />
            )}
          </label>
        ))}
      </div>
      <div style={{ minHeight: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: 'var(--primary)', textAlign: 'center' }}>
        {result || '点击下方按钮开始'}
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={pick}><Play size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />开始</button>
        <button className="btn" onClick={() => { setResult(''); setValues({}); }}>重置</button>
      </div>
    </div>
  );
}
