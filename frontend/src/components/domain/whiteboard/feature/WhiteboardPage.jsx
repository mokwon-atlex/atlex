'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { WhiteboardCanvas } from '@/components/domain/whiteboard/feature/WhiteboardCanvas';
import { WhiteboardToolbar } from '@/components/domain/whiteboard/layout/WhiteboardToolbar';
import { WhiteboardToolPalette } from '@/components/domain/whiteboard/layout/WhiteboardToolPalette';
import {
  useCreateWhiteboard,
  useDeleteWhiteboard,
  useUpdateWhiteboard,
  useWhiteboard,
  useWhiteboards,
} from '@/hooks/queries/whiteboards/useWhiteboards';
import {
  WHITEBOARD_STORAGE_KEY,
  buildWhiteboardSvg,
  createNode,
  createTemplate,
} from '@/lib/whiteboard/whiteboard-utils';
import { useAuthStore } from '@/store/authStore';

function safeParseArray(raw, fallback = []) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * 마인드맵·브레인스토밍 화이트보드 페이지.
 * 로그인 사용자는 서버 API로 보드를 영속화하고, 비로그인 사용자는 로컬 스토리지로 즉시 작업할 수 있다.
 */
export function WhiteboardPage() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const initialTemplate = createTemplate('mindmap');

  const [activeBoardId, setActiveBoardId] = useState(null);
  const [title, setTitle] = useState(initialTemplate.title);
  const [nodes, setNodes] = useState(initialTemplate.nodes);
  const [edges, setEdges] = useState(initialTemplate.edges);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [isDirty, setIsDirty] = useState(false);

  const [activeTool, setActiveTool] = useState('select');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [connectingFromId, setConnectingFromId] = useState(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const { data: boards = [] } = useWhiteboards({ enabled: isLoggedIn });
  const { data: boardDetail } = useWhiteboard(activeBoardId, { enabled: isLoggedIn && Boolean(activeBoardId) });
  const createBoard = useCreateWhiteboard();
  const updateBoard = useUpdateWhiteboard();
  const deleteBoard = useDeleteWhiteboard();

  // 로그인 상태 진입 시 첫 번째 보드 자동 선택, 비로그인 시 localStorage 복원
  useEffect(() => {
    if (isLoggedIn) {
      if (!activeBoardId && boards.length > 0) {
        setActiveBoardId(boards[0].id);
      }
      return;
    }

    try {
      const saved = localStorage.getItem(WHITEBOARD_STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        setTitle(parsed.title || '내 화이트보드');
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
      }
    } catch {
      // 로컬 스토리지 파싱 오류 시 기본 템플릿 유지
    }
  }, [activeBoardId, boards, isLoggedIn]);

  // 서버에서 상세 보드 로드 시 상태 반영
  useEffect(() => {
    if (!boardDetail) return;
    setTitle(boardDetail.title);
    setNodes(safeParseArray(boardDetail.nodesJson));
    setEdges(safeParseArray(boardDetail.edgesJson));
    setHistory([]);
    setRedoStack([]);
    setIsDirty(false);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, [boardDetail]);

  const pushSnapshot = useCallback(
    (nextNodes, nextEdges) => {
      setHistory((prev) => [...prev.slice(-29), { nodes, edges }]);
      setRedoStack([]);
      setNodes(nextNodes);
      setEdges(nextEdges);
      setIsDirty(true);
    },
    [edges, nodes],
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((redo) => [...redo, { nodes, edges }]);
      setNodes(last.nodes);
      setEdges(last.edges);
      setIsDirty(true);
      return prev.slice(0, -1);
    });
  }, [edges, nodes]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setHistory((hist) => [...hist, { nodes, edges }]);
      setNodes(next.nodes);
      setEdges(next.edges);
      setIsDirty(true);
      return prev.slice(0, -1);
    });
  }, [edges, nodes]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedNodeId) {
      pushSnapshot(
        nodes.filter((n) => n.id !== selectedNodeId),
        edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
      );
      setSelectedNodeId(null);
      return;
    }
    if (selectedEdgeId) {
      pushSnapshot(
        nodes,
        edges.filter((e) => e.id !== selectedEdgeId),
      );
      setSelectedEdgeId(null);
    }
  }, [edges, nodes, pushSnapshot, selectedEdgeId, selectedNodeId]);

  useEffect(() => {
    function handleKeyDown(event) {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        handleRedo();
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedNodeId || selectedEdgeId) {
          event.preventDefault();
          handleDeleteSelected();
        }
      } else if (event.key === 'Escape') {
        setConnectingFromId(null);
        setActiveTool('select');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDeleteSelected, handleRedo, handleUndo, selectedEdgeId, selectedNodeId]);

  function handleAddShape(type) {
    const offset = (nodes.length % 6) * 28;
    const newNode = createNode({
      type,
      x: Math.round((260 - pan.x) / zoom + offset),
      y: Math.round((180 - pan.y) / zoom + offset),
    });
    pushSnapshot([...nodes, newNode], edges);
    setSelectedNodeId(newNode.id);
    setSelectedEdgeId(null);
    setActiveTool('select');
  }

  function handleMoveNode(nodeId, x, y) {
    setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n)));
  }

  function handleConnectNode(nodeId) {
    if (!connectingFromId) {
      setConnectingFromId(nodeId);
      return;
    }
    if (connectingFromId !== nodeId) {
      const exists = edges.some((e) => e.from === connectingFromId && e.to === nodeId);
      if (!exists) {
        const nextEdge = {
          id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from: connectingFromId,
          to: nodeId,
          label: '',
        };
        pushSnapshot(nodes, [...edges, nextEdge]);
      }
    }
    setConnectingFromId(null);
  }

  async function handleSave() {
    const payload = {
      title: title.trim() || '새 화이트보드',
      nodesJson: JSON.stringify(nodes),
      edgesJson: JSON.stringify(edges),
    };

    if (!isLoggedIn) {
      try {
        localStorage.setItem(WHITEBOARD_STORAGE_KEY, JSON.stringify({ title: payload.title, nodes, edges }));
        setIsDirty(false);
        toast.success('브라우저에 임시 저장했습니다.');
      } catch {
        toast.error('로컬 저장에 실패했습니다.');
      }
      return;
    }

    try {
      if (activeBoardId) {
        await updateBoard.mutateAsync({ whiteboardId: activeBoardId, ...payload });
      } else {
        const created = await createBoard.mutateAsync(payload);
        if (created?.id) setActiveBoardId(created.id);
      }
      setIsDirty(false);
      toast.success('화이트보드를 저장했습니다.');
    } catch (error) {
      toast.error(error?.message || '저장에 실패했습니다.');
    }
  }

  async function handleCreateBoard() {
    const preset = createTemplate('blank');
    if (!isLoggedIn) {
      pushSnapshot(preset.nodes, preset.edges);
      setTitle(preset.title);
      return;
    }
    try {
      const created = await createBoard.mutateAsync({
        title: `화이트보드 ${boards.length + 1}`,
        nodesJson: '[]',
        edgesJson: '[]',
      });
      if (created?.id) setActiveBoardId(created.id);
      toast.success('새 화이트보드를 만들었습니다.');
    } catch (error) {
      toast.error(error?.message || '보드 생성에 실패했습니다.');
    }
  }

  async function handleDeleteBoard() {
    if (!activeBoardId) return;
    try {
      await deleteBoard.mutateAsync(activeBoardId);
      const remaining = boards.filter((b) => b.id !== activeBoardId);
      setActiveBoardId(remaining[0]?.id ?? null);
      if (remaining.length === 0) {
        const blank = createTemplate('blank');
        setTitle(blank.title);
        setNodes(blank.nodes);
        setEdges(blank.edges);
      }
      toast.success('화이트보드를 삭제했습니다.');
    } catch (error) {
      toast.error(error?.message || '삭제에 실패했습니다.');
    }
  }

  function handleExportSvg() {
    const svg = buildWhiteboardSvg({ title, nodes, edges });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(title || 'whiteboard').replace(/[\\/:*?"<>|]/g, '_')}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) ?? null;

  return (
    <div className="flex h-[calc(100vh-73px)] min-h-[600px] flex-col overflow-hidden border-t border-border bg-background text-foreground">
      <WhiteboardToolbar
        boards={boards}
        activeBoardId={activeBoardId}
        onSelectBoard={setActiveBoardId}
        onCreateBoard={handleCreateBoard}
        onDeleteBoard={handleDeleteBoard}
        title={title}
        onTitleChange={(next) => {
          setTitle(next);
          setIsDirty(true);
        }}
        onApplyTemplate={(preset) => {
          const tpl = createTemplate(preset);
          setTitle(tpl.title);
          pushSnapshot(tpl.nodes, tpl.edges);
        }}
        onSave={handleSave}
        isSaving={createBoard.isPending || updateBoard.isPending}
        isDirty={isDirty}
        isLoggedIn={isLoggedIn}
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
        onZoomOut={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
        onZoomReset={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        onExportSvg={handleExportSvg}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <WhiteboardToolPalette
          activeTool={activeTool}
          onSelectTool={(tool) => {
            setActiveTool(tool);
            setConnectingFromId(null);
          }}
          onAddShape={handleAddShape}
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          onChangeNodeColor={(nodeId, color) =>
            pushSnapshot(
              nodes.map((n) => (n.id === nodeId ? { ...n, color } : n)),
              edges,
            )
          }
          onDeleteSelected={handleDeleteSelected}
        />

        <WhiteboardCanvas
          nodes={nodes}
          edges={edges}
          activeTool={activeTool}
          selectedNodeId={selectedNodeId}
          selectedEdgeId={selectedEdgeId}
          connectingFromId={connectingFromId}
          pan={pan}
          zoom={zoom}
          onPanChange={setPan}
          onZoomChange={setZoom}
          onSelectNode={setSelectedNodeId}
          onSelectEdge={setSelectedEdgeId}
          onMoveNode={handleMoveNode}
          onCommitMove={() => {
            setHistory((prev) => [...prev.slice(-29), { nodes, edges }]);
            setIsDirty(true);
          }}
          onUpdateNodeText={(nodeId, text) =>
            pushSnapshot(
              nodes.map((n) => (n.id === nodeId ? { ...n, text } : n)),
              edges,
            )
          }
          onUpdateEdgeLabel={(edgeId, label) =>
            pushSnapshot(
              nodes,
              edges.map((e) => (e.id === edgeId ? { ...e, label } : e)),
            )
          }
          onConnectNode={handleConnectNode}
        />

        <div className="pointer-events-none absolute right-4 bottom-4 z-10 rounded-lg border border-border/70 bg-card/85 px-3 py-1.5 text-[11px] text-muted-foreground backdrop-blur">
          더블클릭: 텍스트/라벨 편집 · Ctrl+휠: 확대/축소 · Delete: 삭제
        </div>
      </div>
    </div>
  );
}
