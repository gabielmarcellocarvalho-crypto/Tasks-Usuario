import { COLOR_VALUE, type BoardData } from "@/lib/board";

/** Small static drawing of the board for the project list. */
export function BoardPreview({ nodes, edges }: BoardData) {
  if (nodes.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-xs text-muted-foreground">
        Quadro vazio
      </div>
    );
  }
  const boxes = nodes.map((n) => ({ ...n, w: n.w ?? 120, h: n.h ?? 40 }));
  const minX = Math.min(...boxes.map((b) => b.x));
  const maxX = Math.max(...boxes.map((b) => b.x + b.w));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxY = Math.max(...boxes.map((b) => b.y + b.h));
  // At least this much is shown, so a board with one item is not a close-up.
  const width = Math.max(600, maxX - minX + 40);
  const height = Math.max(260, maxY - minY + 40);
  const left = (minX + maxX - width) / 2;
  const top = (minY + maxY - height) / 2;
  const byId = new Map(boxes.map((b) => [b.id, b]));

  return (
    <svg viewBox={`${left} ${top} ${width} ${height}`} className="h-32 w-full p-2" aria-hidden>
      {edges.map((edge) => {
        const a = byId.get(edge.source);
        const b = byId.get(edge.target);
        return a && b ? (
          <line
            key={edge.id}
            x1={a.x + a.w / 2}
            y1={a.y + a.h / 2}
            x2={b.x + b.w / 2}
            y2={b.y + b.h / 2}
            className="stroke-muted-foreground/50"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        ) : null;
      })}
      {boxes.map((b) => (
        <rect
          key={b.id}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={b.shape === "terminal" || b.shape === "topic" ? b.h / 2 : 6}
          fill={COLOR_VALUE[b.color]}
          opacity={b.shape === "text" ? 0.25 : 0.75}
        />
      ))}
    </svg>
  );
}
