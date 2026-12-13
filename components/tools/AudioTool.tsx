'use client';

import { useRef, useState } from 'react';
import { Upload, Download, Play, Pause, Scissors, Waves } from 'lucide-react';

export type AudioOp =
  | 'trim'        // 裁剪区间
  | 'reverse'     // 倒放
  | 'volume'      // 音量增减
  | 'fade'        // 淡入淡出
  | 'speed'       // 变速
  | 'loop'        // 循环次数
  | 'concat'      // 拼接多段
  | 'mix'         // 多轨混音
  | 'toWav'       // 转 WAV
  | 'info';       // 信息

export interface AudioConfig {
  op: AudioOp;
  label: string;
  note?: string;
  /** 该操作是否需要多文件 */
  multi?: boolean;
  defaultValue?: number;
  unit?: string;
}

const WAV_MIME = 'audio/wav';

/* ---------- 音频工具主组件 ---------- */
export default function AudioTool({ op, label, note, multi, defaultValue, unit }: AudioConfig) {
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [value, setValue] = useState(defaultValue ?? 1);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [info, setInfo] = useState<{ name: string; duration: number; size: number; rate: number; channels: number }[]>([]);
  const [result, setResult] = useState<string>('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new AudioContext();
    return ctxRef.current;
  };

  const addFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr = Array.from(list);
    const ctx = getCtx();
    const metas: typeof info = [];
    const decoded: AudioBuffer[] = [];
    for (const f of arr) {
      try {
        const buf = await ctx.decodeAudioData(await f.arrayBuffer());
        decoded.push(buf);
        metas.push({
          name: f.name,
          duration: buf.duration,
          size: f.size,
          rate: buf.sampleRate,
          channels: buf.numberOfChannels,
        });
      } catch {
        setMsg(`无法解码：${f.name}（浏览器不支持该编码格式）`);
      }
    }
    if (!decoded.length) return;
    const newUrls = decoded.map((b) => {
      const wav = encodeWav(b);
      return URL.createObjectURL(wav);
    });
    setFiles((prev) => (multi ? [...prev, ...arr] : arr));
    setUrls((prev) => (multi ? [...prev, ...newUrls] : newUrls));
    setInfo((prev) => (multi ? [...prev, ...metas] : metas));
    if (!multi) {
      const d = metas[0].duration;
      setStart(0);
      setEnd(Number(d.toFixed(2)));
      drawWave(decoded[0]);
    }
    setMsg(`已载入 ${decoded.length} 个音频文件`);
  };

  const drawWave = (buf: AudioBuffer) => {
    const c = waveRef.current;
    if (!c) return;
    const data = buf.getChannelData(0);
    const W = c.width = c.clientWidth * 2 || 1200;
    const H = c.height = 180;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 1;
    const step = Math.max(1, Math.floor(data.length / W));
    ctx.beginPath();
    for (let x = 0; x < W; x++) {
      let min = 1, max = -1;
      for (let i = 0; i < step; i++) {
        const v = data[x * step + i] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.moveTo(x + 0.5, (1 + max) * H / 2);
      ctx.lineTo(x + 0.5, (1 + min) * H / 2);
    }
    ctx.stroke();
  };

  const process = async () => {
    if (!files.length) { setMsg('请先选择音频文件'); return; }
    setBusy(true); setMsg('处理中…');
    try {
      const ctx = getCtx();
      const buffers: AudioBuffer[] = [];
      for (const f of files) {
        buffers.push(await ctx.decodeAudioData(await f.arrayBuffer()));
      }
      let out: AudioBuffer;
      switch (op) {
        case 'trim': out = sliceBuffer(buffers[0], start, end); break;
        case 'reverse': out = reverseBuffer(buffers[0]); break;
        case 'volume': out = applyGain(buffers[0], value); break;
        case 'fade': out = applyFade(buffers[0], Math.min(3, Math.max(0.1, value))); break;
        case 'speed': out = changeSpeed(buffers[0], value); break;
        case 'loop': out = loopBuffer(buffers[0], Math.max(1, Math.round(value))); break;
        case 'concat': out = concatBuffers(buffers); break;
        case 'mix': out = mixBuffers(buffers); break;
        case 'toWav': out = buffers[0]; break;
        default: out = buffers[0];
      }
      const url = URL.createObjectURL(encodeWav(out));
      setResult(url);
      setMsg(`处理完成：${label}，时长 ${out.duration.toFixed(2)} 秒，${out.sampleRate} Hz`);
    } catch (e) {
      setMsg(`处理失败：${e instanceof Error ? e.message : '未知错误'}`);
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    a.download = `${files[0]?.name?.replace(/\.[^.]+$/, '') || 'audio'}-${op}.wav`;
    a.click();
  };

  const playResult = () => {
    if (!result) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const a = new Audio(result);
    a.onended = () => setPlaying(false);
    a.play();
    audioRef.current = a;
    setPlaying(true);
  };

  return (
    <>
      <div className="notice">
        <h3>{label}</h3>
        {note && <p>{note}</p>}
        <p>全部处理在你的浏览器内用 Web Audio API 完成，音频不会上传服务器。</p>
      </div>

      <div className="dropzone" onClick={() => document.getElementById('audio-input')?.click()} style={{ cursor: 'pointer' }}>
        <div className="dz-icon"><Upload size={24} /></div>
        <h3>{files.length ? `已选择 ${files.length} 个文件，点击继续添加` : '选择音频文件'}</h3>
        <p>支持 MP3 / WAV / M4A / OGG / FLAC 等浏览器可解码的格式</p>
        <input id="audio-input" type="file" accept="audio/*" multiple={multi} hidden
          onChange={(e) => e.target.files && addFiles(e.target.files)} />
      </div>

      {info.length > 0 && (
        <>
          <div className="audio-meta">
            {info.map((m, i) => (
              <span key={i}>
                <b>{m.name}</b> · {m.duration.toFixed(2)}s · {m.rate}Hz · {m.channels === 2 ? '立体声' : '单声道'} · {(m.size / 1024).toFixed(0)}KB
              </span>
            ))}
          </div>
          <div className="wave-box"><canvas ref={waveRef} /></div>
        </>
      )}

      {(op === 'trim') && (
        <div className="param-grid" style={{ marginBottom: 12 }}>
          <label className="param"><span>开始秒</span>
            <input type="number" step="0.1" min={0} value={start} onChange={(e) => setStart(+e.target.value || 0)} /></label>
          <label className="param"><span>结束秒</span>
            <input type="number" step="0.1" min={0} value={end} onChange={(e) => setEnd(+e.target.value || 0)} /></label>
        </div>
      )}

      {op !== 'trim' && op !== 'info' && (
        <div className="param-grid" style={{ marginBottom: 12 }}>
          <label className="param">
            <span>
              {op === 'volume' ? '增益 dB' : op === 'speed' ? '速度倍数' : op === 'fade' ? '淡入淡出秒数' : op === 'loop' ? '循环次数' : '参数'}
            </span>
            <input type="number" step="0.1" min={0.1} value={value} onChange={(e) => setValue(+e.target.value || 1)} />
          </label>
        </div>
      )}

      <div className="btn-row">
        <button className="btn btn-primary" onClick={process} disabled={!files.length || busy}>
          <Scissors size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />{busy ? '处理中…' : label}
        </button>
        {result && (
          <>
            <button className="btn" onClick={playResult}>
              {playing ? <Pause size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} /> : <Play size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />}
              {playing ? '停止' : '试听'}
            </button>
            <button className="btn" onClick={download}>
              <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载 WAV
            </button>
          </>
        )}
      </div>

      {msg && <div className="status-line status-ok"><Waves size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />{msg}</div>}
      {note && <p className="hint">{note}</p>}
      <audio ref={audioRef} />
    </>
  );
}

/* ---------- 音频算法 ---------- */

function sliceBuffer(buf: AudioBuffer, startSec: number, endSec: number): AudioBuffer {
  const sr = buf.sampleRate;
  const s = Math.max(0, Math.min(buf.duration, startSec));
  const e = Math.max(s + 0.05, Math.min(buf.duration, endSec || buf.duration));
  const from = Math.floor(s * sr);
  const len = Math.max(1, Math.floor((e - s) * sr));
  const out = new AudioBuffer({ length: len, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    out.copyToChannel(src.subarray(from, from + len), ch);
  }
  return out;
}

function reverseBuffer(buf: AudioBuffer): AudioBuffer {
  const out = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(buf.length);
    for (let i = 0; i < buf.length; i++) dst[i] = src[buf.length - 1 - i];
    out.copyToChannel(dst, ch);
  }
  return out;
}

function applyGain(buf: AudioBuffer, db: number): AudioBuffer {
  const g = Math.pow(10, db / 20);
  const out = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(buf.length);
    for (let i = 0; i < buf.length; i++) dst[i] = Math.max(-1, Math.min(1, src[i] * g));
    out.copyToChannel(dst, ch);
  }
  return out;
}

function applyFade(buf: AudioBuffer, sec: number): AudioBuffer {
  const sr = buf.sampleRate;
  const n = Math.min(Math.floor(sec * sr), Math.floor(buf.length / 2));
  const out = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(src);
    for (let i = 0; i < n; i++) {
      dst[i] = src[i] * (i / n);
      dst[buf.length - 1 - i] = src[buf.length - 1 - i] * (i / n);
    }
    out.copyToChannel(dst, ch);
  }
  return out;
}

function changeSpeed(buf: AudioBuffer, speed: number): AudioBuffer {
  // 变调不变速（重采样）：改变播放速率同时保持音高需要相位声码器，这里采用简单重采样
  const sr = buf.sampleRate;
  const newLen = Math.max(1, Math.floor(buf.length / Math.max(0.1, speed)));
  const out = new AudioBuffer({ length: newLen, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) dst[i] = src[Math.min(src.length - 1, Math.floor(i * speed))];
    out.copyToChannel(dst, ch);
  }
  return out;
}

function loopBuffer(buf: AudioBuffer, times: number): AudioBuffer {
  const total = buf.length * times;
  const out = new AudioBuffer({ length: total, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(total);
    for (let t = 0; t < times; t++) dst.set(src, t * buf.length);
    out.copyToChannel(dst, ch);
  }
  return out;
}

function concatBuffers(list: AudioBuffer[]): AudioBuffer {
  const sr = list[0].sampleRate;
  const ch = Math.max(...list.map((b) => b.numberOfChannels));
  const total = list.reduce((s, b) => s + b.length, 0);
  const out = new AudioBuffer({ length: total, numberOfChannels: ch, sampleRate: sr });
  const dst = new Float32Array(total);
  let off = 0;
  for (const b of list) {
    const src = b.getChannelData(0);
    dst.set(src, off);
    off += b.length;
  }
  out.copyToChannel(dst, 0);
  return out;
}

function mixBuffers(list: AudioBuffer[]): AudioBuffer {
  const sr = list[0].sampleRate;
  const ch = Math.max(...list.map((b) => b.numberOfChannels));
  const total = Math.max(...list.map((b) => b.length));
  const out = new AudioBuffer({ length: total, numberOfChannels: ch, sampleRate: sr });
  for (let c = 0; c < ch; c++) {
    const dst = new Float32Array(total);
    for (const b of list) {
      const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
      for (let i = 0; i < src.length; i++) dst[i] += src[i] / list.length;
    }
    out.copyToChannel(dst, c);
  }
  return out;
}

/* ---------- WAV 编码 ---------- */
function encodeWav(buf: AudioBuffer): Blob {
  const numCh = buf.numberOfChannels;
  const sr = buf.sampleRate;
  const len = buf.length;
  const bytes = len * numCh * 2;
  const ab = new ArrayBuffer(44 + bytes);
  const view = new DataView(ab);
  const ws = (o: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  ws(8, 'WAVE');
  ws(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  ws(36, 'data');
  view.setUint32(40, bytes, true);
  let offset = 44;
  const chans: Float32Array[] = [];
  for (let c = 0; c < numCh; c++) chans.push(buf.getChannelData(c));
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      let s = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: WAV_MIME });
}
