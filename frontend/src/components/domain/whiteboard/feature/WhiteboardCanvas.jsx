'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_NODE_SIZE, getBezierEdgePath, getColorMeta, getNodeCenter } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.2;

/**
 * Draw.io / Mermaid 스타일 마인드맵·브레인스토밍 인터랙티브 캔버스.
 * 노드 드래그, 리사이즈 핸들, 포트 드래그 연결, 더블클릭 인라인 텍스트 편집,
 * 커서 기준 줌, 휠/Space 팬을 지원한다.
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
  onResizeNode,
  onCommitResize,
  onUpdateNodeText,
  onUpdateEdgeLabel,
  onConnectNode,
  onCreateEdge,
}) {
  const containerRef = useRef(null);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  panRef.current = pan;
  zoomRef.current = zoom;

  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editingEdgeId, setEditingEdgeId] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [pointerWorld, setPointerWorld] = useState(null);
  const [spacePressed, setSpacePressed] = useState(false);

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  function toWorldPoint(clientX, clientY) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (clientY - rect.top - panRef.current.y) / zoomRef.current,
    };
  }

  // Space 키 팬 모드 토글 및 선택 노드 Enter 키 인라인 편집 진입
  useEffect(() => {
    function handleKeyDown(event) {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (event.code === 'Space' && !event.repeat) {
        setSpacePressed(true);
      } else if (event.key === 'Enter' && selectedNodeId && !editingNodeId) {
        event.preventDefault();
        setEditingNodeId(selectedNodeId);
      }
    }
    function handleKeyUp(event) {
      if (event.code === 'Space') {
        setSpacePressed(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [editingNodeId, selectedNodeId]);

  // 비수동(non-passive) 휠 리스너: 커서 기준 줌 및 일반 휠/트랙패드 팬 지원
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    function handleNativeWheel(event) {
      event.preventDefault();
      const currentZoom = zoomRef.current;
      const currentPan = panRef.current;

      if (event.ctrlKey || event.metaKey) {
        const rect = el.getBoundingClientRect();
        const offsetX = event.clientX - rect.left;
        const offsetY = event.clientY - rect.top;
        const factor = event.deltaY < 0 ? 1.1 : 0.9;
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((currentZoom * factor).toFixed(2))));
        if (nextZoom === currentZoom) return;

        const worldX = (offsetX - currentPan.x) / currentZoom;
        const worldY = (offsetY - currentPan.y) / currentZoom;
        onZoomChange?.(nextZoom);
        onPanChange?.({
          x: Math.round(offsetX - worldX * nextZoom),
          y: Math.round(offsetY - worldY * nextZoom),
        });
        return;
      }

      onPanChange?.({
        x: Math.round(currentPan.x - event.deltaX),
        y: Math.round(currentPan.y - event.deltaY),
      });
    }

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, [onPanChange, onZoomChange]);

  function handleCanvasPointerDown(event) {
    if (event.target !== event.currentTarget && event.target.dataset.wbBackdrop !== 'true') {
      return;
    }
    setEditingNodeId(null);
    setEditingEdgeId(null);
    onSelectNode?.(null);
    onSelectEdge?.(null);

    if (activeTool === 'pan' || spacePressed || event.button === 1 || event.button === 0) {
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

    if (spacePressed || activeTool === 'pan') {
      setDragState({
        mode: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        originPan: { ...pan },
      });
      return;
    }

    if (activeTool === 'connect') {
      onConnectNode?.(node.id);
      return;
    }

    onSelectEdge?.(null);
    onSelectNode?.(node.id);

    // 더블클릭(event.detail >= 2) 시에는 드래그 상태를 시작하지 않아 인라인 텍스트 편집이 안정적으로 열린다.
    if (activeTool === 'select' && editingNodeId !== node.id && event.detail < 2) {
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

  function handleResizePointerDown(event, node) {
    event.stopPropagation();
    setDragState({
      mode: 'resize',
      nodeId: node.id,
      nodeType: node.type,
      startX: event.clientX,
      startY: event.clientY,
      originW: node.width,
      originH: node.height,
      resized: false,
    });
  }

  function handlePortPointerDown(event, node, portSide) {
    event.stopPropagation();
    onSelectNode?.(node.id);
    onSelectEdge?.(null);
    const portPoint = getPortWorldPoint(node, portSide);
    setPointerWorld(portPoint);
    setDragState({
      mode: 'connect-drag',
      fromId: node.id,
      startPoint: portPoint,
    });
  }

  function handlePointerMove(event) {
    if (activeTool === 'connect' && connectingFromId) {
      setPointerWorld(toWorldPoint(event.clientX, event.clientY));
    }

    if (!dragState) return;

    if (dragState.mode === 'pan') {
      onPanChange?.({
        x: Math.round(dragState.originPan.x + (event.clientX - dragState.startX)),
        y: Math.round(dragState.originPan.y + (event.clientY - dragState.startY)),
      });
      return;
    }

    if (dragState.mode === 'node') {
      const dx = (event.clientX - dragState.startX) / zoom;
      const dy = (event.clientY - dragState.startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragState.moved = true;
      }
      if (!dragState.moved) return;
      onMoveNode?.(dragState.nodeId, Math.round(dragState.originX + dx), Math.round(dragState.originY + dy));
      return;
    }

    if (dragState.mode === 'resize') {
      const dx = (event.clientX - dragState.startX) / zoom;
      const dy = (event.clientY - dragState.startY) / zoom;
      const minSize = DEFAULT_NODE_SIZE[dragState.nodeType] ?? { width: 100, height: 48 };
      const minW = Math.min(minSize.width, 100);
      const minH = Math.min(minSize.height, 48);
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragState.resized = true;
      }
      const nextW = Math.max(minW, Math.round(dragState.originW + dx));
      const nextH = Math.max(minH, Math.round(dragState.originH + dy));
      onResizeNode?.(dragState.nodeId, nextW, nextH);
      return;
    }

    if (dragState.mode === 'connect-drag') {
      setPointerWorld(toWorldPoint(event.clientX, event.clientY));
    }
  }

  function handlePointerUp(event) {
    if (dragState?.mode === 'node' && dragState.moved) {
      onCommitMove?.();
    } else if (dragState?.mode === 'resize' && dragState.resized) {
      onCommitResize?.();
    } else if (dragState?.mode === 'connect-drag') {
      const dropWorld = toWorldPoint(event.clientX, event.clientY);
      const targetNode = [...nodes]
        .reverse()
        .find(
          (n) =>
            n.id !== dragState.fromId &&
            dropWorld.x >= n.x - 10 &&
            dropWorld.x <= n.x + n.width + 10 &&
            dropWorld.y >= n.y - 10 &&
            dropWorld.y <= n.y + n.height + 10,
        );
      if (targetNode) {
        onCreateEdge?.(dragState.fromId, targetNode.id);
      }
      setPointerWorld(null);
    }

    setDragState(null);
  }

  // 드래그 중 포인터가 캔버스 밖으로 나가도 pointerup을 놓치지 않도록 window 이벤트로 보조
  useEffect(() => {
    if (!dragState) return undefined;
    function onWindowPointerMove(event) {
      handlePointerMove(event);
    }
    function onWindowPointerUp(event) {
      handlePointerUp(event);
    }
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    };
  });

  const connectingNode = connectingFromId ? nodeMap.get(connectingFromId) : null;
  const connectingStart =
    dragState?.mode === 'connect-drag' ? dragState.startPoint : connectingNode ? getNodeCenter(connectingNode) : null;

  const gridSize = Math.max(16, Math.round(24 * zoom));

  return (
    <div
      ref={containerRef}
      data-wb-backdrop="true"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        'relative min-h-0 flex-1 overflow-hidden select-none bg-background',
        activeTool === 'pan' || spacePressed || dragState?.mode === 'pan'
          ? 'cursor-grab active:cursor-grabbing'
          : activeTool === 'connect' || dragState?.mode === 'connect-drag'
            ? 'cursor-crosshair'
            : 'cursor-default',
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
            <marker
              id="wb-edge-arrow-selected"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" className="fill-primary" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const { d, midX, midY } = getBezierEdgePath(from, to);
            const isSelected = edge.id === selectedEdgeId;
            const labelText = edge.label ?? '';
            const labelBoxWidth = Math.max(56, labelText.length * 10 + 20);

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
                  className={cn(isSelected ? 'stroke-primary' : 'stroke-muted-foreground/80')}
                  strokeWidth={isSelected ? 2.5 : 2}
                  markerEnd={isSelected ? 'url(#wb-edge-arrow-selected)' : 'url(#wb-edge-arrow)'}
                />
                {labelText ? (
                  <g
                    transform={`translate(${midX}, ${midY})`}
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
                  >
                    <rect
                      x={-labelBoxWidth / 2}
                      y="-11"
                      width={labelBoxWidth}
                      height="22"
                      rx="6"
                      className={cn('fill-card', isSelected ? 'stroke-primary' : 'stroke-border')}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-foreground text-[11px] font-medium"
                    >
                      {labelText}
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
                  onPointerDown={(e) => e.stopPropagation()}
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
                  style={{ left: midX - 64, top: midY - 14 }}
                  className="absolute z-30 h-7 w-32 rounded-md border border-primary bg-card px-2 text-center text-xs text-foreground shadow-sm outline-none"
                />
              );
            })()
          : null}

        {/* 노드 레이어 */}
        {nodes.map((node) => {
          const color = getColorMeta(node.color);
          const isSelected = node.id === selectedNodeId;
          const isHovered = node.id === hoveredNodeId;
          const isConnectingFrom = node.id === connectingFromId;
          const isEditing = node.id === editingNodeId;
          const isDiamond = node.type === 'diamond';
          const isCircle = node.type === 'circle';
          const isMind = node.type === 'mind';
          const isNote = node.type === 'note';
          const showHandles = (isSelected || isHovered) && !isEditing && activeTool === 'select' && !spacePressed;

          return (
            <div
              key={node.id}
              onPointerEnter={() => setHoveredNodeId(node.id)}
              onPointerLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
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
                'group absolute flex items-center justify-center text-center transition-shadow',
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

              <div
                className={cn(
                  'relative z-10 flex h-full w-full items-center justify-center overflow-hidden',
                  isDiamond ? 'px-[22%] py-[18%]' : isCircle ? 'px-[14%] py-[14%]' : 'px-3 py-2',
                )}
              >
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
                      'h-full w-full resize-none bg-transparent text-center text-xs font-semibold leading-[18px] outline-none',
                      isDiamond ? 'text-slate-900' : 'text-foreground',
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      'max-h-full w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-center text-xs font-semibold leading-[18px]',
                      isDiamond ? 'text-slate-900' : 'text-foreground',
                      !node.text && 'text-muted-foreground/70',
                    )}
                  >
                    {node.text || '더블클릭하여 입력'}
                  </span>
                )}
              </div>

              {/* 연결 포트 핸들 (드래그하여 다른 노드와 바로 연결) */}
              {showHandles
                ? ['top', 'right', 'bottom', 'left'].map((side) => (
                    <button
                      key={side}
                      type="button"
                      aria-label={`${side} 연결 포트`}
                      title="드래그하여 다른 노드와 연결"
                      onPointerDown={(e) => handlePortPointerDown(e, node, side)}
                      className={cn(
                        'absolute z-20 size-2.5 rounded-full border border-primary bg-background shadow-xs transition-transform hover:scale-125 hover:bg-primary',
                        side === 'top' && '-top-1.5 left-1/2 -translate-x-1/2 cursor-crosshair',
                        side === 'right' && 'top-1/2 -right-1.5 -translate-y-1/2 cursor-crosshair',
                        side === 'bottom' && '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-crosshair',
                        side === 'left' && 'top-1/2 -left-1.5 -translate-y-1/2 cursor-crosshair',
                      )}
                    />
                  ))
                : null}

              {/* 선택된 노드 리사이즈 핸들 */}
              {isSelected && !isEditing && activeTool === 'select' && !spacePressed ? (
                <button
                  type="button"
                  aria-label="노드 크기 조절"
                  title="드래그하여 크기 조절"
                  onPointerDown={(e) => handleResizePointerDown(e, node)}
                  className="absolute -right-1.5 -bottom-1.5 z-30 size-3 cursor-se-resize rounded-xs border border-primary bg-background shadow-xs hover:bg-primary"
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getPortWorldPoint(node, side) {
  if (side === 'top') return { x: node.x + node.width / 2, y: node.y };
  if (side === 'right') return { x: node.x + node.width, y: node.y + node.height / 2 };
  if (side === 'bottom') return { x: node.x + node.width / 2, y: node.y + node.height };
  return { x: node.x, y: node.y + node.height / 2 };
}
