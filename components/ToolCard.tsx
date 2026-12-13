import Link from 'next/link';
import ToolIcon, { iconColor } from './ToolIcon';
import type { Tool } from '@/lib/tools';

export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}/`} className="tool-card">
      <span className="tool-icon" style={{ backgroundColor: iconColor(tool.slug) }}>
        <ToolIcon name={tool.icon} seed={tool.slug} />
      </span>
      <div className="tool-card-body">
        <h3>{tool.name}</h3>
        <p>{tool.description}</p>
        {tool.status === 'ready' && <span className="badge-ready">可用</span>}
      </div>
    </Link>
  );
}
