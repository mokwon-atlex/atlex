'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { WhiteboardCanvas } from '@/components/domain/whiteboard/feature/WhiteboardCanvas';
import { WhiteboardCreateModal } from '@/components/domain/whiteboard/layout/WhiteboardCreateModal';
import { WhiteboardGallery } from '@/components/domain/whiteboard/layout/WhiteboardGallery';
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
  buildWhiteboardSvg,
  createNode,
  createTemplate,
  loadLocalWhiteboards,
  measureNodeSize,
  safeParseArray,
  saveLocalWhiteboards,
} from '@/lib/whiteboard/whiteboard-utils';
import { useAuthStore } from '@/store/authStore';

function formatWhiteboardError(error, fallbackMessage) {
  if (!error) return '';
  const baseMessage = error?.message || fallbackMessage;
  const status = error?.status ?? error?.response?.status;
  return status ? `${baseMessage} (HTTP ${status})` : baseMessage;
}

/**
 * 마인드맵·브레인스토밍 화이트보드 페이지.
 * 기본 화면은 굿노트·태그 목록 스타일의 보드 갤러리이며, 보드를 선택하거나 새로 만들면 캔버스 편집 화면으로 전환된다.
 * 로그인 사용자는 서버 API로, 비로그인 사용자는 브라우저 로컬 스토리지로 여러 보드를 관리할 수 있다.
 */
export function WhiteboardPage({ initialBoardId = null }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);

  const [viewMode, setViewMode] = useState(initialBoardId ? 'editor' : 'gallery');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createError, setCreateError] = useState('');
  const [localBoards, setLocalBoards] = useState([]);

  const [activeBoardId, setActiveBoardId] = useState(() => {
    if (!initialBoardId) return null;
    const numericId = Number(initialBoardId);
    return Number.isFinite(numericId) && !String(initialBoardId).startsWith('local-') ? numericId : initialBoardId;
  });
  const [title, setTitle] = useState('새 화이트보드');
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [isDirty, setIsDirty] = useState(false);
  const gestureSnapshotRef = useRef(null);

  const [activeTool, setActiveTool] = useState('select');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [connectingFromId, setConnectingFromId] = useState(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const {
    data: serverBoards = [],
    isLoading: isServerLoading,
    error: serverBoardsError,
    refetch: refetchServerBoards,
  } = useWhiteboards({ enabled: isLoggedIn });
  const { data: boardDetail } = useWhiteboard(activeBoardId, {
    enabled: isLoggedIn && viewMode === 'editor' && Boolean(activeBoardId),
  });
  const createBoard = useCreateWhiteboard();
  const updateBoard = useUpdateWhiteboard();
  const deleteBoard = useDeleteWhiteboard();

  const boards = isLoggedIn ? serverBoards : localBoards;

  // 비로그인 진입 시 로컬 스토리지에 저장된 다중 보드 목록 복원
  useEffect(() => {
    if (isLoggedIn) return;
    const loaded = loadLocalWhiteboards();
    setLocalBoards(loaded);
    if (initialBoardId) {
      const matched = loaded.find((board) => String(board.id) === String(initialBoardId));
      if (matched) {
        setActiveBoardId(matched.id);
        setTitle(matched.title || '새 화이트보드');
        setNodes(safeParseArray(matched.nodesJson));
        setEdges(safeParseArray(matched.edgesJson));
        setViewMode('editor');
      } else {
        setViewMode('gallery');
      }
    }
  }, [initialBoardId, isLoggedIn]);

  const applyBoardToEditor = useCallback((board) => {
    setActiveBoardId(board.id);
    setTitle(board.title || '새 화이트보드');
    setNodes(safeParseArray(board.nodesJson));
    setEdges(safeParseArray(board.edgesJson));
    setHistory([]);
    setRedoStack([]);
    setIsDirty(false);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setConnectingFromId(null);
    setActiveTool('select');
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  // 서버 상세 보드 응답이 도착하면 캔버스 상태를 최신 데이터로 동기화
  useEffect(() => {
    if (!isLoggedIn || viewMode !== 'editor' || !boardDetail) return;
    if (boardDetail.id !== activeBoardId) return;
    setTitle(boardDetail.title);
    setNodes(safeParseArray(boardDetail.nodesJson));
    setEdges(safeParseArray(boardDetail.edgesJson));
    setHistory([]);
    setRedoStack([]);
    setIsDirty(false);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, [activeBoardId, boardDetail, isLoggedIn, viewMode]);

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
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, { nodes, edges }]);
    setNodes(last.nodes);
    setEdges(last.edges);
    setIsDirty(true);
  }, [edges, history, nodes]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setHistory((prev) => [...prev, { nodes, edges }]);
    setNodes(next.nodes);
    setEdges(next.edges);
    setIsDirty(true);
  }, [edges, nodes, redoStack]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedNodeId) return;
    const target = nodes.find((n) => n.id === selectedNodeId);
    if (!target) return;
    const duplicated = {
      ...target,
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x: target.x + 28,
      y: target.y + 28,
    };
    pushSnapshot([...nodes, duplicated], edges);
    setSelectedNodeId(duplicated.id);
    setSelectedEdgeId(null);
  }, [edges, nodes, pushSnapshot, selectedNodeId]);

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
    if (viewMode !== 'editor') return;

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
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSave();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
        if (selectedNodeId) {
          event.preventDefault();
          handleDuplicateSelected();
        }
      } else if (selectedNodeId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        pushSnapshot(
          nodes.map((n) => (n.id === selectedNodeId ? { ...n, x: n.x + dx, y: n.y + dy } : n)),
          edges,
        );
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
  });

  // 저장되지 않은 변경사항이 있을 때 페이지 이탈 방지
  useEffect(() => {
    if (viewMode !== 'editor' || !isDirty) return undefined;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, viewMode]);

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
    if (!gestureSnapshotRef.current) {
      gestureSnapshotRef.current = { nodes, edges };
    }
    setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n)));
  }

  function handleResizeNode(nodeId, width, height) {
    if (!gestureSnapshotRef.current) {
      gestureSnapshotRef.current = { nodes, edges };
    }
    setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, width, height, customSize: true } : n)));
  }

  function handleCommitGesture() {
    const snapshot = gestureSnapshotRef.current;
    gestureSnapshotRef.current = null;
    if (!snapshot) return;
    setHistory((prev) => [...prev.slice(-29), snapshot]);
    setRedoStack([]);
    setIsDirty(true);
  }

  function handleCreateEdge(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const exists = edges.some((e) => e.from === fromId && e.to === toId);
    if (exists) return;
    const nextEdge = {
      id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: fromId,
      to: toId,
      label: '',
    };
    pushSnapshot(nodes, [...edges, nextEdge]);
    setSelectedEdgeId(nextEdge.id);
    setSelectedNodeId(null);
  }

  function handleConnectNode(nodeId) {
    if (!connectingFromId) {
      setConnectingFromId(nodeId);
      return;
    }
    if (connectingFromId !== nodeId) {
      handleCreateEdge(connectingFromId, nodeId);
    }
    setConnectingFromId(null);
  }

  async function handleSave({ silent = false } = {}) {
    const payload = {
      title: title.trim() || '새 화이트보드',
      nodesJson: JSON.stringify(nodes),
      edgesJson: JSON.stringify(edges),
    };

    if (!isLoggedIn) {
      const now = new Date().toISOString();
      const targetId = activeBoardId || `local-${Date.now()}`;
      const exists = localBoards.some((b) => b.id === targetId);
      const updatedBoard = { id: targetId, ...payload, updatedAt: now };
      const nextList = exists
        ? [updatedBoard, ...localBoards.filter((b) => b.id !== targetId)]
        : [updatedBoard, ...localBoards];

      if (saveLocalWhiteboards(nextList)) {
        setLocalBoards(nextList);
        setActiveBoardId(targetId);
        setIsDirty(false);
        if (!silent) toast.success('브라우저에 저장했습니다.');
        return true;
      }
      toast.error('로컬 저장에 실패했습니다.');
      return false;
    }

    try {
      if (activeBoardId) {
        await updateBoard.mutateAsync({ whiteboardId: activeBoardId, ...payload });
      } else {
        const created = await createBoard.mutateAsync(payload);
        if (created?.id) setActiveBoardId(created.id);
      }
      setIsDirty(false);
      if (!silent) toast.success('화이트보드를 저장했습니다.');
      return true;
    } catch (error) {
      toast.error(error?.message || '저장에 실패했습니다.');
      return false;
    }
  }

  function handleOpenBoard(board) {
    applyBoardToEditor(board);
    setViewMode('editor');
  }

  async function handleBackToGallery() {
    if (isDirty) {
      const saved = await handleSave({ silent: true });
      if (!saved) return;
    }
    setViewMode('gallery');
  }

  async function handleCreateBoardFromModal({ title: nextTitle, preset }) {
    setCreateError('');
    const tpl = createTemplate(preset);
    const payload = {
      title: nextTitle.trim() || `화이트보드 ${boards.length + 1}`,
      nodesJson: JSON.stringify(tpl.nodes),
      edgesJson: JSON.stringify(tpl.edges),
    };

    if (!isLoggedIn) {
      const created = {
        id: `local-${Date.now()}`,
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      const nextList = [created, ...localBoards];
      if (!saveLocalWhiteboards(nextList)) {
        const message = '새 보드 생성에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.';
        setCreateError(message);
        toast.error(message);
        return;
      }
      setLocalBoards(nextList);
      setIsCreateModalOpen(false);
      applyBoardToEditor(created);
      setViewMode('editor');
      toast.success('새 화이트보드를 만들었습니다.');
      return;
    }

    try {
      const created = await createBoard.mutateAsync(payload);
      if (!created?.id) {
        const message = '보드 생성 응답이 올바르지 않습니다. 잠시 후 다시 시도해 주세요.';
        setCreateError(message);
        toast.error(message);
        return;
      }
      setIsCreateModalOpen(false);
      applyBoardToEditor(created);
      setViewMode('editor');
      toast.success('새 화이트보드를 만들었습니다.');
    } catch (error) {
      const message = formatWhiteboardError(error, '보드 생성에 실패했습니다.');
      setCreateError(message);
      toast.error(message);
    }
  }

  async function handleDeleteBoard(targetBoard) {
    const targetId = targetBoard?.id ?? activeBoardId;
    if (!targetId) return;

    if (!isLoggedIn) {
      const nextList = localBoards.filter((b) => b.id !== targetId);
      saveLocalWhiteboards(nextList);
      setLocalBoards(nextList);
      if (activeBoardId === targetId) {
        setActiveBoardId(null);
        setViewMode('gallery');
      }
      toast.success('화이트보드를 삭제했습니다.');
      return;
    }

    try {
      await deleteBoard.mutateAsync(targetId);
      if (activeBoardId === targetId) {
        setActiveBoardId(null);
        setViewMode('gallery');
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
  const galleryErrorMessage =
    isLoggedIn && serverBoardsError
      ? formatWhiteboardError(serverBoardsError, '화이트보드 목록을 불러오지 못했습니다.')
      : '';

  function handleOpenCreateModal() {
    setCreateError('');
    setIsCreateModalOpen(true);
  }

  function handleCloseCreateModal() {
    setCreateError('');
    setIsCreateModalOpen(false);
  }

  return (
    <>
      {viewMode === 'gallery' ? (
        <WhiteboardGallery
          boards={boards}
          isLoading={isLoggedIn && isServerLoading}
          isLoggedIn={isLoggedIn}
          errorMessage={galleryErrorMessage}
          onRetry={isLoggedIn ? () => refetchServerBoards() : undefined}
          onOpenBoard={handleOpenBoard}
          onOpenCreateModal={handleOpenCreateModal}
          onDeleteBoard={handleDeleteBoard}
        />
      ) : (
        <div className="flex h-[calc(100vh-73px)] min-h-[600px] flex-col overflow-hidden border-t border-border bg-background text-foreground">
          <WhiteboardToolbar
            onBackToGallery={handleBackToGallery}
            title={title}
            onTitleChange={(next) => {
              setTitle(next);
              setIsDirty(true);
            }}
            onSave={() => handleSave()}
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
              onCommitMove={handleCommitGesture}
              onResizeNode={handleResizeNode}
              onCommitResize={handleCommitGesture}
              onUpdateNodeText={(nodeId, text) =>
                pushSnapshot(
                  nodes.map((n) => {
                    if (n.id !== nodeId) return n;
                    const nextSize = measureNodeSize({
                      type: n.type,
                      text,
                      currentWidth: n.width,
                      currentHeight: n.height,
                      customSize: Boolean(n.customSize),
                    });
                    return { ...n, text, width: nextSize.width, height: nextSize.height };
                  }),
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
              onCreateEdge={handleCreateEdge}
            />

            <div className="pointer-events-none absolute right-4 bottom-4 z-10 rounded-lg border border-border/70 bg-card/85 px-3 py-1.5 text-[11px] text-muted-foreground backdrop-blur">
              포트 드래그: 연결 · 더블클릭: 텍스트/라벨 편집 · Ctrl+S: 저장 · Ctrl+D: 복제 · Ctrl+휠: 확대/축소
            </div>
          </div>
        </div>
      )}

      <WhiteboardCreateModal
        open={isCreateModalOpen}
        defaultTitle={`화이트보드 ${boards.length + 1}`}
        isCreating={createBoard.isPending}
        errorMessage={createError}
        onClose={handleCloseCreateModal}
        onCreate={handleCreateBoardFromModal}
      />
    </>
  );
}
