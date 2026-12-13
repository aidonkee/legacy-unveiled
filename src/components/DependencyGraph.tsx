import { useCallback, useEffect, useRef, useState } from "react";

interface DependencyGraphProps {
  isActive: boolean;
}

const nodes = [
  { id: "cart-db", label: "Cart DB Table", x: 50, y: 40 },
  { id: "user-session", label: "User Session", x: 260, y: 20 },
  { id: "php-logic", label: "PHP logic_calc.php", x: 150, y: 140 },
  { id: "jquery-ui", label: "jQuery UI Update", x: 350, y: 130 },
  { id: "discount-svc", label: "Discount Service", x: 80, y: 250 },
];

const edges = [
  { from: "cart-db", to: "php-logic", label: "Direct SQL Query" },
  { from: "user-session", to: "php-logic", label: "Reads" },
  { from: "php-logic", to: "jquery-ui", label: "Updates" },
  { from: "discount-svc", to: "php-logic", label: "API Call" },
  { from: "user-session", to: "cart-db", label: "Session Lookup" },
  { from: "jquery-ui", to: "cart-db", label: "AJAX POST" },
];

const nodePositions: Record<string, { x: number; y: number }> = {};
nodes.forEach((n) => (nodePositions[n.id] = { x: n.x, y: n.y }));

const DependencyGraph = ({ isActive }: DependencyGraphProps) => {
  const [visibleNodes, setVisibleNodes] = useState<number>(0);
  const [visibleEdges, setVisibleEdges] = useState<number>(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive) { setVisibleNodes(0); setVisibleEdges(0); return; }
    const nodeTimers: ReturnType<typeof setTimeout>[] = [];
    nodes.forEach((_, i) => {
      nodeTimers.push(setTimeout(() => setVisibleNodes(i + 1), 200 + i * 200));
    });
    const edgeStart = 200 + nodes.length * 200 + 200;
    const edgeTimers: ReturnType<typeof setTimeout>[] = [];
    edges.forEach((_, i) => {
      edgeTimers.push(setTimeout(() => setVisibleEdges(i + 1), edgeStart + i * 200));
    });
    return () => { nodeTimers.forEach(clearTimeout); edgeTimers.forEach(clearTimeout); };
  }, [isActive]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsPanning(true);
    panStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({
      x: panStart.current.panX + (e.clientX - panStart.current.x),
      y: panStart.current.panY + (e.clientY - panStart.current.y),
    });
  }, [isPanning]);

  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  if (!isActive) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <span className="text-sm font-mono text-muted-foreground">
          Click 'Exhumate System' to map logic...
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none bg-white"
      style={{ cursor: isPanning ? "grabbing" : "grab" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }} className="absolute inset-0">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 480 320">
          <defs>
            <marker id="arrow" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
              <path d="M0,0 L6,2 L0,4" fill="#D1D5DB" />
            </marker>
          </defs>
          {edges.slice(0, visibleEdges).map((edge, i) => {
            const from = nodePositions[edge.from];
            const to = nodePositions[edge.to];
            if (!from || !to) return null;
            const midX = (from.x + 60 + to.x + 60) / 2;
            const midY = (from.y + 18 + to.y + 18) / 2;
            const offsetX = (i % 2 === 0 ? 1 : -1) * 20;
            const pathD = `M${from.x + 60},${from.y + 18} Q${midX + offsetX},${midY - 15} ${to.x + 60},${to.y + 18}`;
            return (
              <g key={i} className="animate-fade-in">
                <path
                  d={pathD}
                  fill="none"
                  stroke="#D1D5DB"
                  strokeWidth="1.5"
                  markerEnd="url(#arrow)"
                  opacity="0.8"
                  strokeDasharray="200"
                  strokeDashoffset="200"
                  style={{ animation: "draw-line 0.5s ease-out forwards" }}
                />
                <text
                  x={midX + offsetX}
                  y={midY - 20}
                  fill="#6B7280"
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="Inter, sans-serif"
                  textAnchor="middle"
                  opacity="0"
                  style={{ animation: "text-appear 0.3s 0.3s ease-out forwards" }}
                >
                  {edge.label}
                </text>
              </g>
            );
          })}
        </svg>
        {nodes.slice(0, visibleNodes).map((node, i) => (
          <div
            key={node.id}
            className="absolute px-4 py-2 rounded-md border border-primary bg-white text-[10px] font-mono font-bold text-black shadow-sm"
            style={{
              left: node.x,
              top: node.y,
              opacity: 0,
              transform: "scale(0.8)",
              animation: `node-appear 0.3s ${i * 0.05}s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards`,
            }}
          >
            {node.label}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes draw-line {
          to { stroke-dashoffset: 0; }
        }
        @keyframes text-appear {
          to { opacity: 1; }
        }
        @keyframes node-appear {
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

export default DependencyGraph;
