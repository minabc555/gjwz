import {
  Flame, FileText, Image, Type, Code2, Sparkles, Mic2, Table2,
  Braces, Binary, ImageDown, QrCode, Hash, FileCode2, Link2, Clock,
  Files, FileType2, Scissors, Minimize2, Droplets, RefreshCw, Expand,
  Crop, ScanText, UserRoundX, Asterisk, Languages, CopyMinus, Regex,
  Fingerprint, Settings2, Monitor, Timer, CheckSquare, BookOpen, Mic,
  Film, GalleryVerticalEnd, Server, FileType, Wrench, Palette, Scale,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const map: Record<string, LucideIcon> = {
  Flame, FileText, Image, Type, Code2, Sparkles, Mic2, Table2,
  Braces, Binary, ImageDown, QrCode, Hash, FileCode2, Link2, Clock,
  Files, FileType2, Scissors, Minimize2, Droplets, RefreshCw, Expand,
  Crop, ScanText, UserRoundX, Asterisk, Languages, CopyMinus, Regex,
  Fingerprint, Settings2, Monitor, Timer, CheckSquare, BookOpen, Mic,
  Film, GalleryVerticalEnd, Server, FileType, Palette, Scale,
};

/** 科技蓝紫配色：根据工具名稳定映射到一组彩色方块 */
const PALETTE = [
  '#4f46e5', '#06b6d4', '#7c3aed', '#2563eb', '#0ea5e9',
  '#6366f1', '#d946ef', '#3b82f6', '#0891b2', '#8b5cf6',
];

function hashColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function iconColor(seed: string): string {
  return hashColor(seed);
}

export default function ToolIcon({ name, seed, size = 20 }: { name: string; seed?: string; size?: number }) {
  const Icon = map[name] || Wrench;
  return <Icon size={size} strokeWidth={1.9} color={seed ? '#fff' : undefined} />;
}
