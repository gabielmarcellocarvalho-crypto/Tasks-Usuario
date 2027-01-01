import { Graph, layout } from "@dagrejs/dagre";

export type Box = { id: string; x: number; y: number; w: number; h: number };
type Side = "t" | "r" | "b" | "l";
export type Link = { id: string; source: string; target: string; from: Side; to: Side };
type Result = { boxes: Map<string, { x: number; y: number }>; links: Link[] };

const COLUMN_GAP = 64;
const ROW_GAP = 18;

/**
 * Classic mind map: branches open to both sides of the root. The side and the
 * order of each branch come from where it is now, so dragging an idea to the
 * other side and tidying up keeps the choice.
 */
export function layoutMindMap(boxes: Box[], links: Link[]): Result {
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const children = new Map<string, string[]>();
  const hasParent = new Set<string>();
  for (const { source, target } of links) {
    if (!byId.has(source) || !byId.has(target) || source === target) continue;
    // An idea hangs from its first parent; other lines are only references.
    if (hasParent.has(target)) continue;
    hasParent.add(target);
    children.set(source, [...(children.get(source) ?? []), target]);
  }

  const placed = new Map<string, { x: number; y: number }>();
  const sideOf = new Map<string, 1 | -1>();
  const heights = new Map<string, number>();
  const sorted = (id: string) =>
    (children.get(id) ?? []).toSorted((a, b) => byId.get(a)!.y - byId.get(b)!.y);

  function measure(id: string): number {
    const kids = children.get(id) ?? [];
    const sum = kids.reduce((total, kid) => total + measure(kid), 0);
    const height = Math.max(byId.get(id)!.h, sum + ROW_GAP * Math.max(0, kids.length - 1));
    heights.set(id, height);
    return height;
  }

  function place(parent: string, kids: string[], side: 1 | -1) {
    const box = byId.get(parent)!;
    const at = placed.get(parent)!;
    const total =
      kids.reduce((sum, kid) => sum + heights.get(kid)!, 0) + ROW_GAP * (kids.length - 1);
    let top = at.y + box.h / 2 - total / 2;
    for (const kid of kids) {
      const own = byId.get(kid)!;
      const height = heights.get(kid)!;
      placed.set(kid, {
        x: side === 1 ? at.x + box.w + COLUMN_GAP : at.x - COLUMN_GAP - own.w,
        y: top + height / 2 - own.h / 2,
      });
      sideOf.set(kid, side);
      place(kid, sorted(kid), side);
      top += height + ROW_GAP;
    }
  }

  // A closed loop has no root and is left where it is.
  for (const root of boxes.filter((b) => !hasParent.has(b.id) && children.has(b.id))) {
    measure(root.id);
    placed.set(root.id, { x: root.x, y: root.y });
    const center = root.x + root.w / 2;
    const kids = sorted(root.id);
    const isLeft = (id: string) => byId.get(id)!.x + byId.get(id)!.w / 2 < center;
    place(root.id, kids.filter((k) => !isLeft(k)), 1);
    place(root.id, kids.filter(isLeft), -1);
  }

  return {
    boxes: placed,
    links: links.map((link) => {
      const side = sideOf.get(link.target);
      if (!side || !children.get(link.source)?.includes(link.target)) return link;
      return side === 1 ? { ...link, from: "r", to: "l" } : { ...link, from: "l", to: "r" };
    }),
  };
}

/** Top to bottom, for processes. Items without lines stay where they are. */
export function layoutWorkflow(boxes: Box[], links: Link[]): Result {
  const known = new Set(boxes.map((b) => b.id));
  const valid = links.filter((l) => known.has(l.source) && known.has(l.target));
  const linked = new Set(valid.flatMap((l) => [l.source, l.target]));
  const members = boxes.filter((b) => linked.has(b.id));
  const placed = new Map<string, { x: number; y: number }>();
  if (members.length === 0) return { boxes: placed, links };

  const graph = new Graph({ multigraph: true });
  graph.setGraph({ rankdir: "TB", nodesep: 50, ranksep: 64 });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const box of members) graph.setNode(box.id, { width: box.w, height: box.h });
  for (const link of valid) graph.setEdge(link.source, link.target, {}, link.id);
  layout(graph);

  for (const box of members) {
    const { x, y } = graph.node(box.id) as { x: number; y: number };
    placed.set(box.id, { x: x - box.w / 2, y: y - box.h / 2 });
  }
  // Keep the drawing where the person is looking: pin the first item.
  const anchor = members[0];
  const moved = placed.get(anchor.id)!;
  const dx = anchor.x - moved.x;
  const dy = anchor.y - moved.y;
  for (const [id, at] of placed) placed.set(id, { x: at.x + dx, y: at.y + dy });

  return {
    boxes: placed,
    links: links.map((link) => {
      const a = placed.get(link.source);
      const b = placed.get(link.target);
      if (!a || !b) return link;
      // A line going back up leaves and arrives by the side, clear of the others.
      return b.y > a.y ? { ...link, from: "b", to: "t" } : { ...link, from: "r", to: "r" };
    }),
  };
}
