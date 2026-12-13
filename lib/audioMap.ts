/** 音频工具映射：slug -> AudioConfig */
export interface AudioConfig {
  op: 'trim' | 'reverse' | 'volume' | 'fade' | 'speed' | 'loop' | 'concat' | 'mix' | 'toWav' | 'info';
  label: string;
  note?: string;
  multi?: boolean;
  defaultValue?: number;
  unit?: string;
}

export const audioMap: Record<string, AudioConfig> = {
  // 剪辑类
  'mp3cut': { op: 'trim', label: '裁剪音频', note: '指定起止秒数，导出裁剪后的音频。' },
  'mp3daofang': { op: 'reverse', label: '音频倒放' },
  'mp3loop': { op: 'loop', label: '循环播放', defaultValue: 2 },
  'mp3pj': { op: 'concat', label: '拼接音频', multi: true, note: '按选择顺序依次拼接多个音频文件。' },
  'mp3hy': { op: 'mix', label: '多轨混音', multi: true, note: '所有轨道等比混合，输出单声道混音结果。' },
  'mp3addvoice': { op: 'volume', label: '调整音量', defaultValue: 6, note: '正数为放大，负数为衰减，单位 dB。' },
  'v2compress': { op: 'volume', label: '压缩音频（动态压低）', defaultValue: -6, note: '通过整体衰减实现轻量压缩。' },
  'mp4addvoice': { op: 'volume', label: '提升音量', defaultValue: 6, note: '提升音量后导出。视频音轨处理需服务端转码，此处处理音频文件。' },
  'mp4removebg': { op: 'volume', label: '降低背景音', defaultValue: -10, note: '降低音量以压低背景音，视频分离人声需 AI 模型。' },
  // 转换类
  'v2wav': { op: 'toWav', label: '转为 WAV', note: '输出 16bit PCM 无损 WAV，兼容所有播放器。' },
  'pcm': { op: 'toWav', label: '转为 PCM / WAV' },
  'wma': { op: 'toWav', label: '转为 WAV', note: 'WMA 解码依赖浏览器，部分版本需先转码。' },
  'aiff': { op: 'toWav', label: '转为 WAV' },
  'flac': { op: 'toWav', label: '转为 WAV' },
  'v2mp3': { op: 'toWav', label: '转为 WAV', note: '浏览器原生不支持 MP3 编码，输出无损 WAV 后可用本地工具转 MP3。' },
  'v2acc': { op: 'toWav', label: '转为 WAV', note: 'AAC 编码需额外库，此处输出等价无损 WAV。' },
  'v2ogg': { op: 'toWav', label: '转为 WAV', note: 'OGG 编码需额外库，此处输出等价无损 WAV。' },
  'mp3oups': { op: 'toWav', label: '转为 WAV', note: 'Opus 编码需额外库，此处输出等价无损 WAV。' },
  'v2oga': { op: 'toWav', label: '转为 WAV' },
  'ac3': { op: 'toWav', label: '转为 WAV' },
  'amr': { op: 'toWav', label: '转为 WAV' },
  's2m4a': { op: 'toWav', label: '转为 WAV' },
  // 变速 / 淡入淡出
  'mp4speed': { op: 'speed', label: '调整速度', defaultValue: 1.5, note: '变速同时改变音高；视频变速需服务端转码。' },
  'mp3getback': { op: 'info', label: '查看音频信息', note: '分离伴奏需 AI 音源分离模型，此处提供时长/采样率等参数查看。' },
  'mp3getvoice': { op: 'info', label: '查看音频信息', note: '人声提取需 AI 音源分离模型。' },
  'voice2text': { op: 'info', label: '查看音频信息', note: '语音转文字需接入语音识别服务，可先在此确认文件参数。' },
  'mp42text': { op: 'info', label: '查看信息', note: '视频转文字需先提取音轨再经语音识别引擎处理，可使用「提取视频音频 MP3」得到音轨后配合转写工具。' },
};

export function getAudioConfig(slug: string): AudioConfig | undefined {
  return audioMap[slug];
}
