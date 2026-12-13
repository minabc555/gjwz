'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Play, RefreshCw, Volume2 } from 'lucide-react';
import {
  EMOTION_PRESETS,
  fetchVoices,
  hasTtsProxy,
  isEdgeBrowser,
  synthesize,
  voiceMeta,
  voiceName,
  type EdgeVoice,
} from '@/lib/edgeTts';

const DEFAULT_VOICE = 'zh-CN-XiaoxiaoNeural';

export default function TtsTool() {
  const [voices, setVoices] = useState<EdgeVoice[]>([]);
  const [voice, setVoice] = useState(DEFAULT_VOICE);
  const [emotion, setEmotion] = useState('general');
  const [speed, setSpeed] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const urlRef = useRef('');

  // 服务端渲染与首屏客户端渲染保持一致，避免 hydration 报错
  const [edge, setEdge] = useState(true);

  useEffect(() => {
    setEdge(isEdgeBrowser());
  }, []);

  const proxyOn = hasTtsProxy();

  const [voiceErr, setVoiceErr] = useState('');

  const loadVoices = () => {
    setVoiceErr('');
    fetchVoices()
      .then((list) => {
        setVoices(list);
        if (!list.some((v) => v.ShortName === DEFAULT_VOICE) && list.length) {
          setVoice(list[0].ShortName);
        }
      })
      .catch(() => setVoiceErr('音色列表加载失败'));
  };

  useEffect(() => {
    loadVoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const chinese = voices.filter((v) => v.Locale.startsWith('zh'));
  const others = voices.filter((v) => !v.Locale.startsWith('zh'));
  const current = voices.find((v) => v.ShortName === voice);

  /** 情绪预设：写入语速/音调滑杆，用户可在此基础上继续微调 */
  const applyEmotion = (id: string) => {
    setEmotion(id);
    const p = EMOTION_PRESETS.find((x) => x.id === id);
    if (p) {
      setSpeed(p.speed);
      setPitch(p.pitch);
    }
  };

  const run = async () => {
    if (!text.trim()) {
      setErr('请先输入要转换的文字');
      return;
    }
    setBusy(true);
    setErr('');
    setMsg('正在合成语音…');
    try {
      const blob = await synthesize({
        text, voice, speed, pitch, locale: current?.Locale,
      });
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setAudioUrl(url);
      setMsg(`合成完成，音频大小 ${(blob.size / 1024).toFixed(1)} KB`);
      window.setTimeout(() => audioRef.current?.play().catch(() => undefined), 60);
    } catch (e) {
      setMsg('');
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `文字转语音-${voice}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '')}.mp3`;
    a.click();
  };

  return (
    <>
      {!edge && (
        <div className="notice">
          <h3>{proxyOn ? '已启用语音代理' : '建议使用 Edge 浏览器'}</h3>
          {proxyOn ? (
            <p>
              本站已配置语音代理，可以正常合成与下载。若仍失败，请检查代理服务是否可用。
            </p>
          ) : (
            <>
              <p>
                微软的语音服务会校验请求的浏览器标识，浏览器自身无法修改该标识，
                因此当前浏览器直连会被拒绝（403）。使用 <code>Microsoft Edge</code>{' '}
                打开本页即可正常合成与下载；Edge 移动版（手机 / 平板）同样支持。
              </p>
            </>
          )}
        </div>
      )}

      <p className="hint" style={{ marginTop: 0, marginBottom: 18 }}>
        选择配音角色与情绪，输入文字后转换；支持调节语速与音调，转换完成后可直接试听并下载音频。
      </p>

      <label className="panel-label">选择配音主角</label>
      <div className="tts-voices">
        {chinese.length === 0 && !voiceErr && <span className="hint">正在加载音色…</span>}
        {voiceErr && (
          <span className="hint" style={{ gridColumn: '1 / -1' }}>
            {voiceErr}
            <button className="btn" style={{ marginLeft: 10, padding: '3px 10px', fontSize: 12 }} onClick={loadVoices}>
              <RefreshCw size={12} style={{ marginRight: 4 }} />重试
            </button>
          </span>
        )}
        {chinese.map((v) => (
          <button
            key={v.ShortName}
            type="button"
            className={`tts-voice${voice === v.ShortName ? ' tts-voice-active' : ''}`}
            onClick={() => setVoice(v.ShortName)}
          >
            <span className="tts-voice-name">{voiceName(v)}</span>
            <span className="tts-voice-meta">{voiceMeta(v)}</span>
          </button>
        ))}
      </div>

      <div className="param-grid" style={{ marginTop: 18 }}>
        <label className="param">
          <span>情绪预设</span>
          <select className="tts-select" value={emotion} onChange={(e) => applyEmotion(e.target.value)}>
            {emotion === 'custom' && <option value="custom">自定义</option>}
            {EMOTION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <label className="param">
          <span>语速（x{speed.toFixed(2)}）</span>
          <input
            type="range" min={0.8} max={3} step={0.01} value={speed}
            onChange={(e) => { setSpeed(Number(e.target.value)); setEmotion('custom'); }}
          />
        </label>
        <label className="param">
          <span>音调（{pitch.toFixed(2)}）</span>
          <input
            type="range" min={1} max={2} step={0.02} value={pitch}
            onChange={(e) => { setPitch(Number(e.target.value)); setEmotion('custom'); }}
          />
        </label>
        <label className="param">
          <span>其它语言音色</span>
          <select className="tts-select" value={others.some((v) => v.ShortName === voice) ? voice : ''}
            onChange={(e) => e.target.value && setVoice(e.target.value)}>
            <option value="">使用上方中文角色</option>
            {others.map((v) => (
              <option key={v.ShortName} value={v.ShortName}>
                {voiceName(v)}（{v.Locale}）
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="hint" style={{ margin: '8px 0 0' }}>
        情绪预设会同步写入下方语速与音调，可继续手动微调。
      </p>

      <label className="panel-label" style={{ marginTop: 20 }}>
        输入内容（{text.length} 字）
      </label>
      <textarea
        className="field"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="输入内容（文字转语音）"
        rows={7}
      />

      <div className="btn-row">
        <button className="btn btn-primary" onClick={run} disabled={busy || !text.trim()}>
          {busy ? <><Loader2 size={15} className="spin" style={{ marginRight: 6 }} />合成中…</> : <><Volume2 size={15} style={{ marginRight: 6 }} />开始合成</>}
        </button>
        <button className="btn" onClick={() => audioRef.current?.play()} disabled={!audioUrl}>
          <Play size={15} style={{ marginRight: 6 }} />试听
        </button>
        <button className="btn" onClick={download} disabled={!audioUrl}>
          <Download size={15} style={{ marginRight: 6 }} />下载 MP3
        </button>
        <button className="btn" onClick={() => { setText(''); setAudioUrl(''); setMsg(''); setErr(''); }} disabled={busy}>
          <RefreshCw size={15} style={{ marginRight: 6 }} />清空
        </button>
      </div>

      {msg && <div className="status-line status-ok">{msg}</div>}
      {err && <div className="status-line status-err">{err}</div>}

      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      {audioUrl && <audio ref={audioRef} src={audioUrl} controls className="tts-audio" />}
    </>
  );
}
