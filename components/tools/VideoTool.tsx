'use client';

import { useRef, useState } from 'react';
import { Upload, Download, Video, Loader2, AlertTriangle } from 'lucide-react';
import { r2Url } from '@/lib/site';

export type VideoOp =
  | 'convert'   // 格式转换
  | 'extractAudio' // 提取音频
  | 'compress'  // 压缩
  | 'rotate'    // 旋转
  | 'reverse'   // 倒放
  | 'speed'     // 变速
  | 'toGif'     // 转 GIF
  | 'mirror'    // 镜像
  | 'watermarkRemove' // 去水印
  | 'screenshot';  // 视频截图

export interface VideoConfig {
  op: VideoOp;
  label: string;
  note?: string;
  /** 目标格式 */
  format?: string;
  /** 目标宽高 */
  size?: [number, number];
}

const FFMPEG_CORE_KEY = 'ffmpeg/ffmpeg-core.js';
const FFMPEG_WASM_KEY = 'ffmpeg/ffmpeg-core.wasm';

export default function VideoTool({ op, label, note, format, size }: VideoConfig) {
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const ffmpegRef = useRef<any>(null);

  const coreUrl = r2Url(FFMPEG_CORE_KEY);
  const wasmUrl = r2Url(FFMPEG_WASM_KEY);

  const loadFfmpeg = async () => {
    if (ffmpegRef.current) return ffmpegRef.current;
    if (!coreUrl || !wasmUrl) {
      setMsg('未配置 R2 资源地址，无法加载 FFmpeg 核心。请在 .env 中设置 NEXT_PUBLIC_R2_DOMAIN 并上传 ffmpeg-core 文件。');
      return null;
    }
    setMsg('正在加载 FFmpeg 核心…');
    // @ts-ignore - 动态加载 UMD 包
    await import(/* webpackIgnore: true */ `${coreUrl}`);
    const w = window as any;
    if (!w.FFmpegWASM) {
      setMsg('FFmpeg 核心加载失败，请检查 R2 上的 ffmpeg-core.js 是否可跨域访问。');
      return null;
    }
    const ffmpeg = await w.FFmpegWASM({
      locateFile: (path: string) => (path.endsWith('.wasm') ? wasmUrl : `${coreUrl.replace(/\/[^/]+$/, '')}/${path}`),
    });
    ffmpegRef.current = ffmpeg;
    setReady(true);
    return ffmpeg;
  };

  const run = async () => {
    if (!file) { setMsg('请先选择视频文件'); return; }
    setBusy(true); setProgress(0); setLogs([]); setMsg('处理中…');
    try {
      const ffmpeg = await loadFfmpeg();
      if (!ffmpeg) { setBusy(false); return; }

      const { fetchFile, toBlobURL } = await import('@ffmpeg/util');
      void toBlobURL;

      const inputName = 'input.' + (file.name.split('.').pop() || 'mp4');
      const outputName = `output.${format || 'mp4'}`;

      await ffmpeg.writeFile(inputName, await fetchFile(file));
      setMsg('转码中…');

      const args = buildArgs(op, inputName, outputName, size);
      const code = await ffmpeg.exec(args, (e: any) => {
        if (e?.progress) setProgress(Math.round(e.progress * 100));
      });

      if (code !== 0) {
        setMsg(`转码失败（退出码 ${code}）。请尝试较小的文件或不同格式。`);
        setBusy(false);
        return;
      }

      const data = await ffmpeg.readFile(outputName);
      const blob = new Blob([data.buffer], { type: mimeFor(format) });
      setResult(URL.createObjectURL(blob));
      setMsg(`处理完成：${label}`);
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
    a.download = `output.${format || 'mp4'}`;
    a.click();
  };

  const screenshot = () => {
    if (!file) { setMsg('请先选择视频文件'); return; }
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.src = url;
    v.currentTime = 0.1;
    v.onloadeddata = () => {
      const c = document.createElement('canvas');
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d')!.drawImage(v, 0, 0);
      setResult(c.toDataURL('image/png'));
      setMsg(`已截取首帧（${v.videoWidth}×${v.videoHeight}），可下载 PNG`);
      URL.revokeObjectURL(url);
    };
    v.onerror = () => { setMsg('无法解码该视频文件'); URL.revokeObjectURL(url); };
  };

  const isScreenshot = op === 'screenshot';

  return (
    <>
      <span className="privacy-note">文件仅在本地浏览器处理，不上传服务器</span>

      <div className="notice" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <AlertTriangle size={16} style={{ color: '#d97706' }} />需要 FFmpeg 核心
        </h3>
        <p>视频处理依赖 FFmpeg.wasm（约 30MB），从 R2 懒加载，不影响页面首屏速度。未配置 R2 时无法处理，请参考 README 的「部署 FFmpeg 到 R2」一节。</p>
      </div>

      <div className="dropzone" onClick={() => document.getElementById('video-input')?.click()} style={{ cursor: 'pointer' }}>
        <div className="dz-icon">{isScreenshot ? <Video size={24} /> : <Upload size={24} />}</div>
        <h3>{file ? `已选择：${file.name}` : '选择视频文件'}</h3>
        <p>支持 MP4 / MOV / AVI / MKV / WebM 等浏览器可解码的格式</p>
        <input id="video-input" type="file" accept="video/*" hidden
          onChange={(e) => { setFile(e.target.files?.[0] || null); setMsg(''); setResult(''); }} />
      </div>

      <div className="btn-row">
        <button className="btn btn-primary" onClick={isScreenshot ? screenshot : run} disabled={busy || !file}>
          {busy ? <Loader2 size={15} className="spin" style={{ verticalAlign: '-2px', marginRight: 4 }} /> : <Video size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />}
          {busy ? `处理中 ${progress}%` : label}
        </button>
        {result && !isScreenshot && (
          <button className="btn" onClick={download}>
            <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载结果
          </button>
        )}
        {result && isScreenshot && (
          <button className="btn" onClick={() => {
            const a = document.createElement('a');
            a.href = result; a.download = 'frame.png'; a.click();
          }}>
            <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载 PNG
          </button>
        )}
      </div>

      {msg && <div className="status-line status-ok">{msg}</div>}
      {note && <p className="hint">{note}</p>}
      {result && !isScreenshot && (
        <video src={result} controls style={{ width: '100%', maxHeight: 400, marginTop: 14, borderRadius: 8, border: '1px solid var(--border)' }} />
      )}
      {result && isScreenshot && (
        <img src={result} alt="截图" style={{ width: '100%', maxHeight: 420, marginTop: 14, borderRadius: 8, border: '1px solid var(--border)' }} />
      )}
      <p className="hint">视频解码与转码全部在浏览器内完成，文件不会上传到服务器。</p>
    </>
  );
}

function buildArgs(op: VideoOp, input: string, output: string, size?: [number, number]): string[] {
  const base = ['-i', input];
  switch (op) {
    case 'convert':
      return [...base, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', ...(size ? ['-vf', `scale=${size[0]}:${size[1]}`] : []), output];
    case 'extractAudio':
      return [...base, '-vn', '-c:a', 'libmp3lame', '-q:a', '4', output.replace(/\.\w+$/, '.mp3')];
    case 'compress':
      return [...base, '-c:v', 'libx264', '-crf', '30', '-preset', 'fast', '-c:a', 'aac', '-b:a', '96k', ...(size ? ['-vf', `scale=${size[0]}:${size[1]}`] : []), output];
    case 'rotate':
      return [...base, '-vf', 'transpose=1', '-c:a', 'copy', output];
    case 'reverse':
      return [...base, '-vf', 'reverse', '-af', 'areverse', output];
    case 'speed':
      return [...base, '-filter:v', 'setpts=0.5*PTS', '-filter:a', 'atempo=2.0', output];
    case 'toGif':
      return [...base, '-vf', 'fps=10,scale=480:-1:flags=lanczos', output.replace(/\.\w+$/, '.gif')];
    case 'mirror':
      return [...base, '-vf', 'hflip', '-c:a', 'copy', output];
    case 'watermarkRemove':
      return [...base, '-vf', 'delogo=x=0:y=0:w=100:h=50', '-c:a', 'copy', output];
    default:
      return [...base, output];
  }
}

function mimeFor(fmt?: string): string {
  switch (fmt) {
    case 'mp4': return 'video/mp4';
    case 'webm': return 'video/webm';
    case 'gif': return 'image/gif';
    case 'mp3': return 'audio/mpeg';
    case 'avi': return 'video/x-msvideo';
    case 'mov': return 'video/quicktime';
    default: return 'application/octet-stream';
  }
}
