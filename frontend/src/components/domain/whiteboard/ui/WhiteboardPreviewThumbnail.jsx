'use client';

import { Sparkles } from 'lucide-react';
import { getBezierEdgePath, getColorMeta } from '@/lib/whiteboard/whiteboard-utils';

/**
 * 저장된 화이트보드의 노드·연결선을 카드용 미니 SVG 썸네일로 렌더링한다.
 */
export function WhiteboardPreviewThumbnail({ nodes = [], edges = [] }) {
  if (!nodes.length) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-muted/40 text-muted-foreground/70"
        style={{
          backgroundImage: 'radial-gradient(color-mix(in oklab, var(--border) 75%, transparent) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        <Sparkles className="size-5 opacity-60" />
        <span className="text-[11px] font-medium">빈 캔버스</span>
      </div>
    );
  }

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const padding = 48;
  const minX = Math.min(...nodes.map((n) => n.x ?? 0)) - padding;
  const minY = Math.min(...nodes.map((n) => n.y ?? 0)) - padding;
  const maxX = Math.max(...nodes.map((n) => (n.x ?? 0) + (n.width ?? 150))) + padding;
  const maxY = Math.max(...nodes.map((n) => (n.y ?? 0) + (n.height ?? 60))) + padding;
  const width = Math.max(320, maxX - minX);
  const height = Math.max(200, maxY - minY);

  return (
    <div
      className="h-full w-full bg-muted/35 p-2"
      style={{
        backgroundImage: 'radial-gradient(color-mix(in oklab, var(--border) 75%, transparent) 1px, transparent 1px)',
        backgroundSize: '14px 14px',
      }}
    >
      <svg
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="h-full w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid meet"
      >
        {edges.map((edge) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;
          const { d } = getBezierEdgePath(from, to);
          return <path key={edge.id} d={d} fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />;
        })}

        {nodes.map((node) => {
          const color = getColorMeta(node.color);
          const w = node.width ?? 150;
          const h = node.height ?? 60;
          const x = node.x ?? 0;
          const y = node.y ?? 0;
          const cx = x + w / 2;
          const cy = y + h / 2;

          if (node.type === 'circle') {
            return (
              <ellipse
                key={node.id}
                cx={cx}
                cy={cy}
                rx={w / 2}
                ry={h / 2}
                fill={color.fill}
                stroke={color.stroke}
                strokeWidth="3.5"
              />
            );
          }

          if (node.type === 'diamond') {
            const pts = `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
            return <polygon key={node.id} points={pts} fill={color.fill} stroke={color.stroke} strokeWidth="3.5" />;
          }

          return (
            <rect
              key={node.id}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={node.type === 'mind' ? 24 : 10}
              fill={color.fill}
              stroke={color.stroke}
              strokeWidth="3.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
