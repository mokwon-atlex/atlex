'use client';

import { useRef, useState } from 'react';
import { getBezierEdgePath, getColorMeta, getNodeCenter } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

/**
 * Draw.io 스타일 마인드맵·브레인스토밍 인터랙티브 캔버스.
 * 노드 드래그, 더블클릭 인라인 텍스트 편집, 연결선 생성/라벨 편집, 팬·줌을 지원한다.
 */
export function WhiteboardCanvas({
  nodes,
  edges,
  activeTool,
  selectedNodeId,
  selectedEdgeId,
  connectingFromId,
  pan,
  zoom,
  onPanChange,
  onZoomChange,
  onSelectNode,
  onSelectEdge,
  onMoveNode,
  onCommitMove,
  onUpdateNodeText,
  onUpdateEdgeLabel,
  onConnectNode,
}) {
  const containerRef = useRef(null);
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editingEdgeId, setEditingEdgeId] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [pointerWorld, setPointerWorld] = useState(null);

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  function toWorldPoint(clientX, clientY) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }

  function handleCanvasPointerDown(event) {
    if (event.target !== event.currentTarget && event.target.dataset.wbBackdrop !== 'true') {
      return;
    }
    setEditingNodeId(null);
    setEditingEdgeId(null);
    onSelectNode?.(null);
    onSelectEdge?.(null);

    if (activeTool === 'pan' || event.button === 1 || event.button === 0) {
      setDragState({
        mode: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        originPan: { ...pan },
      });
    }
  }

  function handleNodePointerDown(event, node) {
    event.stopPropagation();

    if (activeTool === 'connect') {
      onConnectNode?.(node.id);
      return;
    }

    onSelectEdge?.(null);
    onSelectNode?.(node.id);

    if (activeTool === 'select' && editingNodeId !== node.id) {
      setDragState({
        mode: 'node',
        nodeId: node.id,
        startX: event.clientX,
        startY: event.clientY,
        originX: node.x,
        originY: node.y,
        moved: false,
      });
    }
  }

  function handlePointerMove(event) {
    if (activeTool === 'connect' && connectingFromId) {
      setPointerWorld(toWorldPoint(event.clientX, event.clientY));
    }

    if (!dragState) return;

    if (dragState.mode === 'pan') {
      onPanChange?.({
        x: dragState.originPan.x + (event.clientX - dragState.startX),
        y: dragState.originPan.y + (event.clientY - dragState.startY),
      });
      return;
    }

    if (dragState.mode === 'node') {
      const dx = (event.clientX - dragState.startX) / zoom;
      const dy = (event.clientY - dragState.startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragState.moved = true;
      }
      onMoveNode?.(dragState.nodeId, Math.round(dragState.originX + dx), Math.round(dragState.originY + dy));
    }
  }

  function handlePointerUp() {
    if (dragState?.mode === 'node' && dragState.moved) {
      onCommitMove?.();
    }
    setDragState(null);
  }

  function handleWheel(event) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    onZoomChange?.(Math.min(2.2, Math.max(0.35, Number((zoom + delta).toFixed(2)))));
  }

  const connectingNode = connectingFromId ? nodeMap.get(connectingFromId) : null;
  const connectingStart = connectingNode ? getNodeCenter(connectingNode) : null;

  const gridSize = Math.max(16, Math.round(24 * zoom));

  return (
    <div
      ref={containerRef}
      data-wb-backdrop="true"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      className={cn(
        'relative min-h-0 flex-1 overflow-hidden select-none bg-background',
        activeTool === 'pan' || dragState?.mode === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
      )}
      style={{
        backgroundImage:
          'radial-gradient(circle, color-mix(in oklab, var(--muted-foreground) 24%, transparent) 1px, transparent 1px)',
        backgroundPosition: `${pan.x % gridSize}px ${pan.y % gridSize}px`,
        backgroundSize: `${gridSize}px ${gridSize}px`,
      }}
    >
      <div
        data-wb-backdrop="true"
        className="absolute inset-0 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        {/* SVG 연결선 레이어 */}
        <svg className="pointer-events-none absolute top-0 left-0 h-[4000px] w-[4000px] overflow-visible">
          <defs>
            <marker
              id="wb-edge-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" className="fill-muted-foreground" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const { d, midX, midY } = getBezierEdgePath(from, to);
            const isSelected = edge.id === selectedEdgeId;

            return (
              <g key={edge.id} className="pointer-events-auto cursor-pointer">
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="16"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode?.(null);
                    onSelectEdge?.(edge.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onSelectEdge?.(edge.id);
                    setEditingEdgeId(edge.id);
                  }}
                />
                <path
                  d={d}
                  fill="none"
                  className={cn(isSelected ? 'stroke-primary' : 'stroke-muted-foreground/75')}
                  strokeWidth={isSelected ? 3 : 2}
                  markerEnd="url(#wb-edge-arrow)"
                />
                {edge.label ? (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect x="-36" y="-11" width="72" height="22" rx="6" className="fill-card stroke-border" />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-foreground text-[11px] font-medium"
                    >
                      {edge.label}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {connectingStart && pointerWorld ? (
            <line
              x1={connectingStart.x}
              y1={connectingStart.y}
              x2={pointerWorld.x}
              y2={pointerWorld.y}
              strokeDasharray="6 4"
              className="stroke-primary"
              strokeWidth="2"
            />
          ) : null}
        </svg>

        {/* 연결선 라벨 인라인 편집 */}
        {editingEdgeId
          ? (() => {
              const edge = edges.find((item) => item.id === editingEdgeId);
              const from = edge ? nodeMap.get(edge.from) : null;
              const to = edge ? nodeMap.get(edge.to) : null;
              if (!edge || !from || !to) return null;
              const { midX, midY } = getBezierEdgePath(from, to);
              return (
                <input
                  autoFocus
                  defaultValue={edge.label ?? ''}
                  placeholder="관계 라벨"
                  onClick={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    onUpdateEdgeLabel?.(edge.id, e.target.value.trim());
                    setEditingEdgeId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onUpdateEdgeLabel?.(edge.id, e.currentTarget.value.trim());
                      setEditingEdgeId(null);
                    } else if (e.key === 'Escape') {
                      setEditingEdgeId(null);
                    }
                  }}
                  style={{ left: midX - 56, top: midY - 14 }}
                  className="absolute z-30 h-7 w-28 rounded-md border border-primary bg-card px-2 text-center text-xs text-foreground shadow-sm outline-none"
                />
              );
            })()
          : null}

        {/* 노드 레이어 */}
        {nodes.map((node) => {
          const color = getColorMeta(node.color);
          const isSelected = node.id === selectedNodeId;
          const isConnectingFrom = node.id === connectingFromId;
          const isEditing = node.id === editingNodeId;
          const isDiamond = node.type === 'diamond';
          const isCircle = node.type === 'circle';
          const isMind = node.type === 'mind';
          const isNote = node.type === 'note';

          return (
            <div
              key={node.id}
              onPointerDown={(e) => handleNodePointerDown(e, node)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingNodeId(node.id);
              }}
              style={{
                left: node.x,
                top: node.y,
                width: node.width,
                height: node.height,
              }}
              className={cn(
                'absolute flex items-center justify-center p-2 text-center transition-shadow',
                !isDiamond && 'border-2 shadow-sm',
                !isDiamond && color.bg,
                !isDiamond && color.border,
                isMind && 'rounded-full',
                isCircle && 'rounded-full',
                isNote && 'rounded-md shadow-md',
                node.type === 'rect' && 'rounded-lg',
                (isSelected || isConnectingFrom) &&
                  !isDiamond &&
                  'ring-2 ring-primary ring-offset-2 ring-offset-background',
              )}
            >
              {isDiamond ? (
                <svg
                  viewBox={`0 0 ${node.width} ${node.height}`}
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <polygon
                    points={`${node.width / 2},2 ${node.width - 2},${node.height / 2} ${node.width / 2},${node.height - 2} 2,${node.height / 2}`}
                    fill={color.fill}
                    stroke={isSelected || isConnectingFrom ? 'var(--primary)' : color.stroke}
                    strokeWidth={isSelected || isConnectingFrom ? 3 : 2}
                  />
                </svg>
              ) : null}

              {isEditing ? (
                <textarea
                  autoFocus
                  defaultValue={node.text}
                  onPointerDown={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    onUpdateNodeText?.(node.id, e.target.value);
                    setEditingNodeId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onUpdateNodeText?.(node.id, e.currentTarget.value);
                      setEditingNodeId(null);
                    } else if (e.key === 'Escape') {
                      setEditingNodeId(null);
                    }
                  }}
                  className={cn(
                    'relative z-10 h-full w-full resize-none bg-transparent text-center text-xs font-semibold outline-none',
                    isDiamond ? 'text-slate-900' : 'text-foreground',
                  )}
                />
              ) : (
                <span
                  className={cn(
                    'relative z-10 break-words text-xs font-semibold leading-snug',
                    isDiamond ? 'px-4 text-slate-900' : 'text-foreground',
                  )}
                >
                  {node.text || '더블클릭하여 입력'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
