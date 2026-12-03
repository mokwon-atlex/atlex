export const WHITEBOARD_STORAGE_KEY = 'atlex_whiteboard_local_v1';
export const WHITEBOARD_LOCAL_LIST_KEY = 'atlex_whiteboard_boards_v2';

export const WHITEBOARD_SORT_OPTIONS = [
  { value: 'recent', label: '최신 수정순' },
  { value: 'name', label: '이름순' },
  { value: 'nodes', label: '노드 많은 순' },
];

export const WHITEBOARD_TEMPLATES = [
  {
    id: 'blank',
    label: '빈 보드',
    description: '깨끗한 캔버스에서 자유롭게 시작',
  },
  {
    id: 'mindmap',
    label: '마인드맵',
    description: '핵심 주제를 중심으로 가지를 확장',
  },
  {
    id: 'brainstorm',
    label: '브레인스토밍',
    description: '스티커 메모와 분기로 아이디어 정리',
  },
];

export function safeParseArray(raw, fallback = []) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * 비로그인 사용자의 로컬 화이트보드 목록을 불러온다.
 * 기존 단일 보드 키(`atlex_whiteboard_local_v1`)에 데이터가 있으면 자동 마이그레이션한다.
 */
export function loadLocalWhiteboards() {
  if (typeof window === 'undefined') return [];
  try {
    const rawList = localStorage.getItem(WHITEBOARD_LOCAL_LIST_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed)) return parsed;
    }

    const legacyRaw = localStorage.getItem(WHITEBOARD_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy && Array.isArray(legacy.nodes) && Array.isArray(legacy.edges)) {
        const migrated = [
          {
            id: `local-${Date.now()}`,
            title: legacy.title || '내 화이트보드',
            nodesJson: JSON.stringify(legacy.nodes),
            edgesJson: JSON.stringify(legacy.edges),
            updatedAt: new Date().toISOString(),
          },
        ];
        localStorage.setItem(WHITEBOARD_LOCAL_LIST_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // 스토리지 접근 또는 파싱 실패 시 빈 목록 반환
  }
  return [];
}

/**
 * 비로그인 사용자의 로컬 화이트보드 목록을 저장한다.
 */
export function saveLocalWhiteboards(boards) {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(WHITEBOARD_LOCAL_LIST_KEY, JSON.stringify(boards));
    return true;
  } catch {
    return false;
  }
}

/**
 * 보드 수정 시각을 카드 메타 표시용 문자열로 변환한다.
 */
export function formatBoardDate(value) {
  if (!value) return '방금 전';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0 && diffMs < 60_000) return '방금 전';
  if (diffMs >= 0 && diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}분 전`;

  const sameYear = now.getFullYear() === date.getFullYear();
  if (sameYear) {
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

export const NODE_COLORS = [
  { id: 'slate', label: '기본', bg: 'bg-card', border: 'border-border', fill: '#f8fafc', stroke: '#94a3b8' },
  {
    id: 'blue',
    label: '파랑',
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    border: 'border-sky-400/70',
    fill: '#e0f2fe',
    stroke: '#38bdf8',
  },
  {
    id: 'emerald',
    label: '초록',
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-400/70',
    fill: '#d1fae5',
    stroke: '#34d399',
  },
  {
    id: 'amber',
    label: '노랑',
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    border: 'border-amber-400/80',
    fill: '#fef3c7',
    stroke: '#fbbf24',
  },
  {
    id: 'rose',
    label: '분홍',
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    border: 'border-rose-400/70',
    fill: '#ffe4e6',
    stroke: '#fb7185',
  },
  {
    id: 'violet',
    label: '보라',
    bg: 'bg-violet-50 dark:bg-violet-950/60',
    border: 'border-violet-400/70',
    fill: '#ede9fe',
    stroke: '#a78bfa',
  },
];

export const DEFAULT_NODE_SIZE = {
  mind: { width: 170, height: 56 },
  note: { width: 168, height: 112 },
  rect: { width: 156, height: 64 },
  diamond: { width: 136, height: 96 },
  circle: { width: 120, height: 120 },
};

export function createNode({ type = 'mind', x = 240, y = 180, text, color } = {}) {
  const size = DEFAULT_NODE_SIZE[type] ?? DEFAULT_NODE_SIZE.mind;
  const defaultText =
    type === 'note' ? '아이디어 메모' : type === 'diamond' ? '분기 조건' : type === 'mind' ? '핵심 키워드' : '노드';
  return {
    id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    x,
    y,
    width: size.width,
    height: size.height,
    text: text ?? defaultText,
    color: color ?? (type === 'note' ? 'amber' : type === 'mind' ? 'blue' : 'slate'),
  };
}

export function createTemplate(preset) {
  if (preset === 'mindmap') {
    return {
      title: '마인드맵 보드',
      nodes: [
        { id: 'm1', type: 'mind', x: 360, y: 220, width: 180, height: 60, text: '핵심 주제', color: 'violet' },
        { id: 'm2', type: 'mind', x: 110, y: 110, width: 160, height: 54, text: '문제 정의', color: 'blue' },
        { id: 'm3', type: 'mind', x: 110, y: 330, width: 160, height: 54, text: '기술 스택', color: 'emerald' },
        { id: 'm4', type: 'mind', x: 630, y: 110, width: 160, height: 54, text: '아키텍처', color: 'amber' },
        { id: 'm5', type: 'mind', x: 630, y: 330, width: 160, height: 54, text: '다음 액션', color: 'rose' },
      ],
      edges: [
        { id: 'me1', from: 'm1', to: 'm2', label: '' },
        { id: 'me2', from: 'm1', to: 'm3', label: '' },
        { id: 'me3', from: 'm1', to: 'm4', label: '' },
        { id: 'me4', from: 'm1', to: 'm5', label: '' },
      ],
    };
  }

  if (preset === 'brainstorm') {
    return {
      title: '브레인스토밍 보드',
      nodes: [
        {
          id: 'b1',
          type: 'note',
          x: 120,
          y: 120,
          width: 170,
          height: 112,
          text: '사용자 페인포인트 정리',
          color: 'amber',
        },
        { id: 'b2', type: 'note', x: 340, y: 120, width: 170, height: 112, text: '핵심 기능 아이디어', color: 'blue' },
        {
          id: 'b3',
          type: 'note',
          x: 560,
          y: 120,
          width: 170,
          height: 112,
          text: '우선순위 & MVP 범위',
          color: 'emerald',
        },
        { id: 'b4', type: 'diamond', x: 356, y: 300, width: 138, height: 96, text: '바로 실행?', color: 'rose' },
      ],
      edges: [
        { id: 'be1', from: 'b1', to: 'b2', label: '영감' },
        { id: 'be2', from: 'b2', to: 'b3', label: '정리' },
        { id: 'be3', from: 'b2', to: 'b4', label: '검토' },
      ],
    };
  }

  return {
    title: '새 화이트보드',
    nodes: [],
    edges: [],
  };
}

export function getNodeCenter(node) {
  return {
    x: node.x + node.width / 2,
    y: node.y + node.height / 2,
  };
}

export function getBezierEdgePath(fromNode, toNode) {
  const start = getNodeCenter(fromNode);
  const end = getNodeCenter(toNode);
  const dx = Math.abs(end.x - start.x) * 0.45;
  const cx1 = start.x + (end.x >= start.x ? dx : -dx);
  const cx2 = end.x + (end.x >= start.x ? -dx : dx);
  return {
    d: `M ${start.x} ${start.y} C ${cx1} ${start.y}, ${cx2} ${end.y}, ${end.x} ${end.y}`,
    midX: (start.x + end.x) / 2,
    midY: (start.y + end.y) / 2,
  };
}

export function getColorMeta(colorId) {
  return NODE_COLORS.find((item) => item.id === colorId) ?? NODE_COLORS[0];
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function getWhiteboardBounds(nodes) {
  const padding = 60;
  const minX = nodes.length ? Math.min(...nodes.map((n) => n.x)) - padding : 0;
  const minY = nodes.length ? Math.min(...nodes.map((n) => n.y)) - padding : 0;
  const maxX = nodes.length ? Math.max(...nodes.map((n) => n.x + n.width)) + padding : 800;
  const maxY = nodes.length ? Math.max(...nodes.map((n) => n.y + n.height)) + padding : 500;
  const width = Math.max(400, maxX - minX);
  const height = Math.max(300, maxY - minY);
  return { minX, minY, width, height };
}

export function buildWhiteboardSvg({ title, nodes, edges }) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const { minX, minY, width, height } = getWhiteboardBounds(nodes);

  const edgeSvg = edges
    .map((edge) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return '';
      const { d, midX, midY } = getBezierEdgePath(from, to);
      const label = edge.label
        ? `<text x="${midX}" y="${midY - 6}" text-anchor="middle" font-size="12" fill="#475569">${escapeXml(edge.label)}</text>`
        : '';
      return `<path d="${d}" fill="none" stroke="#64748b" stroke-width="2" marker-end="url(#wb-arrow)" />${label}`;
    })
    .join('');

  const nodeSvg = nodes
    .map((node) => {
      const color = getColorMeta(node.color);
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      let shape = `<rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="${
        node.type === 'mind' ? 24 : 10
      }" fill="${color.fill}" stroke="${color.stroke}" stroke-width="2" />`;
      if (node.type === 'circle') {
        shape = `<ellipse cx="${cx}" cy="${cy}" rx="${node.width / 2}" ry="${node.height / 2}" fill="${color.fill}" stroke="${color.stroke}" stroke-width="2" />`;
      } else if (node.type === 'diamond') {
        const pts = `${cx},${node.y} ${node.x + node.width},${cy} ${cx},${node.y + node.height} ${node.x},${cy}`;
        shape = `<polygon points="${pts}" fill="${color.fill}" stroke="${color.stroke}" stroke-width="2" />`;
      }
      return `${shape}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" font-weight="600" fill="#0f172a">${escapeXml(node.text)}</text>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <title>${escapeXml(title)}</title>
  <defs>
    <marker id="wb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
    </marker>
  </defs>
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#ffffff" />
  ${edgeSvg}
  ${nodeSvg}
</svg>`;
}

/**
 * 화이트보드 SVG를 고해상도(최대 2x) PNG File 객체로 렌더링한다.
 * 게시글 본문 삽입 시 기존 이미지 업로드 API와 XSS 정제 규칙을 그대로 통과하도록 변환한다.
 */
export async function renderWhiteboardToPngFile({ title, nodes, edges }) {
  const { width, height } = getWhiteboardBounds(nodes);
  const svgMarkup = buildWhiteboardSvg({ title, nodes, edges });
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await new Promise((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('화이트보드 이미지 변환에 실패했습니다.'));
      img.src = objectUrl;
    });

    const maxDim = Math.max(width, height, 1);
    const scale = Math.min(2, 2400 / maxDim);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('브라우저 캔버스를 초기화할 수 없습니다.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('화이트보드 PNG 생성에 실패했습니다.'));
        }
      }, 'image/png');
    });

    const normalizedName = (title || 'whiteboard').replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '');
    const safeName = normalizedName || 'whiteboard';
    return new File([pngBlob], `${safeName}.png`, { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
