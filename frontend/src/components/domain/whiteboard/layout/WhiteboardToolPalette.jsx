'use client';

import { ArrowUpRight, Circle, Diamond, Hand, MousePointer2, Network, Square, StickyNote, Trash2 } from 'lucide-react';
import { NODE_COLORS } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

const TOOLS = [
  { id: 'select', label: '선택 · 이동', icon: MousePointer2 },
  { id: 'pan', label: '캔버스 이동', icon: Hand },
  { id: 'connect', label: '연결선', icon: ArrowUpRight },
];

const SHAPES = [
  { type: 'mind', label: '마인드 노드', icon: Network },
  { type: 'note', label: '스티커 메모', icon: StickyNote },
  { type: 'rect', label: '사각형', icon: Square },
  { type: 'diamond', label: '분기 마름모', icon: Diamond },
  { type: 'circle', label: '원형', icon: Circle },
];

/**
 * Draw.io 스타일 좌측 도구·도형 팔레트 및 선택 요소 속성 패널.
 */
export function WhiteboardToolPalette({
  activeTool,
  onSelectTool,
  onAddShape,
  selectedNode,
  selectedEdge,
  onChangeNodeColor,
  onDeleteSelected,
}) {
  return (
    <div className="pointer-events-none absolute top-4 left-4 z-20 flex flex-col gap-2">
      <div className="pointer-events-auto flex flex-col gap-1 rounded-xl border border-border/80 bg-card/95 p-1.5 shadow-md backdrop-blur">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              aria-pressed={active}
              onClick={() => onSelectTool?.(tool.id)}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <Icon className="size-4" />
            </button>
          );
        })}

        <div className="my-1 h-px bg-border" />

        {SHAPES.map((shape) => {
          const Icon = shape.icon;
          return (
            <button
              key={shape.type}
              type="button"
              title={`${shape.label} 추가`}
              aria-label={`${shape.label} 추가`}
              onClick={() => onAddShape?.(shape.type)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>

      {selectedNode || selectedEdge ? (
        <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-border/80 bg-card/95 p-2 shadow-md backdrop-blur">
          {selectedNode ? (
            <div className="grid grid-cols-3 gap-1">
              {NODE_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  title={color.label}
                  aria-label={`색상 ${color.label}`}
                  onClick={() => onChangeNodeColor?.(selectedNode.id, color.id)}
                  className={cn(
                    'h-5 w-5 rounded-full border-2 transition-transform hover:scale-110',
                    selectedNode.color === color.id ? 'border-foreground ring-1 ring-primary' : 'border-border',
                  )}
                  style={{ backgroundColor: color.fill }}
                />
              ))}
            </div>
          ) : null}

          <button
            type="button"
            onClick={onDeleteSelected}
            aria-label="선택 요소 삭제"
            className="flex h-8 items-center justify-center gap-1 rounded-lg border border-border px-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" />
            삭제
          </button>
        </div>
      ) : null}
    </div>
  );
}
