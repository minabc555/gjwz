'use client';

import { useEffect, useRef, useState } from 'react';
import { Circle, Square, Download, MonitorPlay } from 'lucide-react';

export default function ScreenRecordTool() {
  const [recording, setRecording] = useState(false);
  const [msg, setMsg] = useState('');
  const [result, setResult] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [withAudio, setWithAudio] = useState(true);
  const [supported, setSupported] = useState(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      setSupported(false);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const start = async () => {
    if (!supported) {
      setMsg('当前浏览器不支持屏幕录制（需 Chrome/Edge 且支持 getDisplayMedia）。');
      return;
    }
    try {
      let stream: MediaStream;
      if (withAudio) {
        try {
          // 同时采集麦克风，失败则退回纯画面
          const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
          const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
          const tracks = [...display.getVideoTracks(), ...mic.getAudioTracks()];
          stream = new MediaStream(tracks);
        } catch {
          stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        }
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      }

      streamRef.current = stream;
      chunksRef.current = [];
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = rec;

      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setResult(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setElapsed(0);
        if (timerRef.current) clearInterval(timerRef.current);
        setMsg(`录制完成，文件大小 ${(blob.size / 1024 / 1024).toFixed(2)} MB（WebM 格式，可用 FFmpeg 转 MP4）`);
      };

      rec.start(1000);
      setRecording(true);
      setResult('');
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((v) => v + 1), 1000);
      setMsg('录制中，请切换到需要录制的窗口…');

      // 用户从浏览器 UI 停止共享时也要结束
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      });
    } catch (e) {
      setMsg(`无法开始录制：${e instanceof Error ? e.message : '未知错误'}`);
    }
  };

  const stop = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    a.download = `screen-record-${Date.now()}.webm`;
    a.click();
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <>
      <div className="notice">
        <h3>在线屏幕录制</h3>
        <p>直接调用浏览器原生屏幕捕获 API，无需安装任何插件。录制的文件在你的设备本地生成，不上传服务器。</p>
      </div>

      {!supported && (
        <div className="notice" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
          <p>当前浏览器不支持屏幕录制接口，请使用 Chrome / Edge 最新版。</p>
        </div>
      )}

      <div className="param-grid" style={{ margin: '12px 0' }}>
        <label className="param" style={{ gridColumn: 'span 2' }}>
          <span>录音源</span>
          <select value={withAudio ? 'mic+screen' : 'screen'} onChange={(e) => setWithAudio(e.target.value === 'mic+screen')}>
            <option value="mic+screen">屏幕 + 麦克风</option>
            <option value="screen">仅屏幕画面</option>
          </select>
        </label>
      </div>

      <div className="btn-row">
        {!recording ? (
          <button className="btn btn-primary" onClick={start}>
            <Circle size={15} style={{ verticalAlign: '-2px', marginRight: 4, fill: 'currentColor' }} />开始录制
          </button>
        ) : (
          <button className="btn" onClick={stop} style={{ background: '#ef4444', borderColor: '#ef4444', color: '#fff' }}>
            <Square size={15} style={{ verticalAlign: '-2px', marginRight: 4, fill: 'currentColor' }} />停止录制 {mm}:{ss}
          </button>
        )}
        {result && (
          <button className="btn" onClick={download}>
            <Download size={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />下载 WebM
          </button>
        )}
      </div>

      {msg && <div className="status-line status-ok"><MonitorPlay size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />{msg}</div>}

      {result && (
        <video src={result} controls style={{ width: '100%', maxHeight: 420, marginTop: 14, borderRadius: 8, border: '1px solid var(--border)' }} />
      )}
      <p className="hint">录制产物为 WebM 格式，可用站内「MP4 转换器」转成 MP4 后再上传到视频平台。</p>
    </>
  );
}
