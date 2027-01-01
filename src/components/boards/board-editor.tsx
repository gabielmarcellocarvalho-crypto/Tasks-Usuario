"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  addEdge,
  Background,
  ConnectionLineType,
  ConnectionMode,
  Controls,
  MarkerType,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  Copy,
  Diamond,
  Pencil,
  Plus,
  RectangleHorizontal,
  Redo2,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  WandSparkles,
  Lightbulb,
  CirclePlay,
} from "lucide-react";
import { BoardItem, EditingContext, type ItemNode } from "@/components/boards/board-item";
import { useAutosave, type SaveStatus } from "@/components/boards/use-autosave";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  COLOR_LABEL,
  COLOR_VALUE,
  COLORS,
  SHAPE_LABEL,
  SHAPES,
  type BoardData,
  type Color,
  type Shape,
} from "@/lib/board";
import { layoutMindMap, layoutWorkflow, type Link as LayoutLink } from "@/lib/board-layout";
import { cn } from "@/lib/utils";
import type { BoardKind } from "@/generated/prisma/client";

type Side = "t" | "r" | "b" | "l";
type Snapshot = { nodes: ItemNode[]; edges: Edge[] };
type EditorProps = {
  id: string;
  title: string;
  kind: BoardKind;
  version: number;
  data: BoardData;
};

const nodeTypes = { item: BoardItem };
const HISTORY = 100;
const newId = () => crypto.randomUUID().slice(0, 12);

const SHAPE_ICON: Record<Shape, typeof Plus> = {
  topic: Lightbulb,
  step: RectangleHorizontal,
  decision: Diamond,
  terminal: CirclePlay,
  note: StickyNote,
  text: Type,
};
const DEFAULT_COLOR: Record<Shape, Color> = {
  topic: "blue",
  step: "gray",
  decision: "yellow",
  terminal: "green",
  note: "yellow",
  text: "gray",
};

const sizeOf = (node: ItemNode) => ({
  w: node.measured?.width ?? 130,
  h: node.measured?.height ?? 44,
});

/** Ideas are joined by a plain curve; everything else by an arrow. */
function styleEdge(edge: Edge, nodes: ItemNode[]): Edge {
  const target = nodes.find((n) => n.id === edge.target);
  return target?.data.shape === "topic"
    ? { ...edge, type: "default", markerEnd: undefined }
    : { ...edge, type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed } };
}

function toFlow(data: BoardData): Snapshot {
  const nodes: ItemNode[] = data.nodes.map(({ id, x, y, label, shape, color }) => ({
    id,
    type: "item",
    position: { x, y },
    data: { label, shape, color },
  }));
  return {
    nodes,
    edges: data.edges.map((e) =>
      styleEdge(
        {
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.from,
          targetHandle: e.to,
          label: e.label,
        },
        nodes,
      ),
    ),
  };
}

function toData({ nodes, edges }: Snapshot): BoardData {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      x: Math.round(n.position.x),
      y: Math.round(n.position.y),
      w: n.measured?.width && Math.round(n.measured.width),
      h: n.measured?.height && Math.round(n.measured.height),
      label: n.data.label,
      shape: n.data.shape,
      color: n.data.color,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      from: (e.sourceHandle ?? "b") as Side,
      to: (e.targetHandle ?? "t") as Side,
      label: typeof e.label === "string" && e.label ? e.label : undefined,
    })),
  };
}

export function BoardEditor(props: EditorProps) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}

function Editor({ id: boardId, title, kind, version, data }: EditorProps) {
  const [initial] = useState(() => toFlow(data));
  const [nodes, setNodes, onNodesChange] = useNodesState<ItemNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const flow = useReactFlow<ItemNode, Edge>();

  const [editing, setEditing] = useState<string | null>(null);
  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const [history, setHistory] = useState({ undo: 0, redo: 0 });

  const [json, content] = useMemo(() => {
    const board = toData({ nodes, edges });
    const sizeless = board.nodes.map((n) => ({ ...n, w: undefined, h: undefined }));
    return [JSON.stringify(board), JSON.stringify({ ...board, nodes: sizeless })];
  }, [nodes, edges]);
  const { status, retry } = useAutosave(boardId, version, json, content);

  const selected = nodes.filter((n) => n.selected);
  const selectedEdge = selected.length === 0 ? edges.find((e) => e.selected) : undefined;
  const one = selected.length === 1 ? selected[0] : undefined;

  const syncHistory = useCallback(
    () => setHistory({ undo: past.current.length, redo: future.current.length }),
    [],
  );
  const now = useCallback(
    (): Snapshot => ({ nodes: flow.getNodes(), edges: flow.getEdges() }),
    [flow],
  );

  /** Call before changing anything, so it can be undone. */
  const remember = useCallback(() => {
    past.current = [...past.current.slice(-HISTORY + 1), now()];
    future.current = [];
    syncHistory();
  }, [now, syncHistory]);

  function travel(from: typeof past, to: typeof future) {
    const snapshot = from.current.pop();
    if (!snapshot) return;
    to.current.push(now());
    setEditing(null);
    setNodes(snapshot.nodes);
    setEdges(snapshot.edges);
    syncHistory();
  }
  const undo = () => travel(past, future);
  const redo = () => travel(future, past);

  function arrange({ nodes: ns, edges: es }: Snapshot): Snapshot {
    const mind = kind === "MINDMAP";
    const members = mind ? ns.filter((n) => n.data.shape === "topic") : ns;
    const boxes = members.map((n) => ({ id: n.id, ...n.position, ...sizeOf(n) }));
    const links: LayoutLink[] = es.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      from: (e.sourceHandle ?? "b") as Side,
      to: (e.targetHandle ?? "t") as Side,
    }));
    const result = (mind ? layoutMindMap : layoutWorkflow)(boxes, links);
    const byId = new Map(result.links.map((l) => [l.id, l]));
    return {
      nodes: ns.map((n) => ({ ...n, position: result.boxes.get(n.id) ?? n.position })),
      edges: es.map((e) => ({
        ...e,
        sourceHandle: byId.get(e.id)!.from,
        targetHandle: byId.get(e.id)!.to,
      })),
    };
  }

  function tidy() {
    remember();
    const next = arrange(now());
    setNodes(next.nodes);
    setEdges(next.edges);
    requestAnimationFrame(() => void flow.fitView({ duration: 300, maxZoom: 1.2, padding: 0.2 }));
  }

  /** Adds an item, optionally joined to another, and starts typing in it. */
  function add(
    shape: Shape,
    position: { x: number; y: number },
    link?: { source: string; from: Side; to: Side; color?: Color },
  ) {
    remember();
    const current = now();
    const id = newId();
    const node: ItemNode = {
      id,
      type: "item",
      position,
      selected: true,
      data: { label: "", shape, color: link?.color ?? DEFAULT_COLOR[shape] },
    };
    let next: Snapshot = {
      nodes: [...current.nodes.map((n) => ({ ...n, selected: false })), node],
      edges: current.edges.map((e) => ({ ...e, selected: false })),
    };
    if (link) {
      const edge = {
        id: newId(),
        source: link.source,
        target: id,
        sourceHandle: link.from,
        targetHandle: link.to,
      };
      next.edges = [...next.edges, styleEdge(edge, next.nodes)];
      if (kind === "MINDMAP" && shape === "topic") next = arrange(next);
    }
    setNodes(next.nodes);
    setEdges(next.edges);
    setEditing(id);

    // Keep what was just added in view, on a phone above all.
    const placed = next.nodes.find((n) => n.id === id)!;
    void flow.setCenter(placed.position.x + 65, placed.position.y + 22, {
      zoom: flow.getZoom(),
      duration: 250,
    });
  }

  function addLoose(shape: Shape) {
    const area = document.getElementById("board-canvas")!.getBoundingClientRect();
    const center = flow.screenToFlowPosition({
      x: area.left + area.width / 2,
      y: area.top + area.height / 2,
    });
    // Step aside when something is already there.
    const taken = () =>
      flow.getNodes().some((n) => {
        const { w, h } = sizeOf(n);
        return (
          center.x < n.position.x + w + 16 &&
          center.x + 180 > n.position.x - 16 &&
          center.y < n.position.y + h + 16 &&
          center.y + 100 > n.position.y - 16
        );
      });
    while (taken()) center.x += 48;
    add(shape, center);
  }

  /** The next idea or step, joined to `from`. */
  function addNext(from: ItemNode) {
    const { w, h } = sizeOf(from);
    const { x, y } = from.position;
    const outgoing = flow.getEdges().filter((e) => e.source === from.id);

    if (from.data.shape === "topic") {
      const incoming = flow.getEdges().find((e) => e.target === from.id);
      const left = incoming
        ? incoming.sourceHandle === "l"
        : outgoing.filter((e) => e.sourceHandle === "l").length <
          outgoing.filter((e) => e.sourceHandle !== "l").length;
      const lowest = Math.max(
        y,
        ...outgoing.map((e) => (flow.getNode(e.target)?.position.y ?? y) + 62),
      );
      add(
        "topic",
        { x: left ? x - 200 : x + w + 64, y: lowest },
        {
          source: from.id,
          from: left ? "l" : "r",
          to: left ? "r" : "l",
          // Each branch off the center gets its own color and keeps it.
          color: incoming ? from.data.color : COLORS[1 + ((outgoing.length + 1) % 5)],
        },
      );
      return;
    }
    add(
      "step",
      { x: x + w / 2 - 65 + outgoing.length * 190, y: y + h + 64 },
      { source: from.id, from: "b", to: "t" },
    );
  }

  function addSibling(from: ItemNode) {
    const parent = flow.getEdges().find((e) => e.target === from.id)?.source;
    const node = parent ? flow.getNode(parent) : undefined;
    if (from.data.shape === "topic" && node) addNext(node);
    else setEditing(from.id);
  }

  function change(values: Partial<ItemNode["data"]>) {
    remember();
    const current = now();
    const next = current.nodes.map((n) =>
      n.selected ? { ...n, data: { ...n.data, ...values } } : n,
    );
    setNodes(next);
    if (values.shape) setEdges(current.edges.map((e) => styleEdge(e, next)));
  }

  function duplicate() {
    remember();
    const current = now();
    const ids = new Map(current.nodes.filter((n) => n.selected).map((n) => [n.id, newId()]));
    setNodes([
      ...current.nodes.map((n) => ({ ...n, selected: false })),
      ...current.nodes
        .filter((n) => ids.has(n.id))
        .map((n) => ({
          ...n,
          id: ids.get(n.id)!,
          position: { x: n.position.x + 32, y: n.position.y + 32 },
        })),
    ]);
    setEdges([
      ...current.edges,
      ...current.edges
        .filter((e) => ids.has(e.source) && ids.has(e.target))
        .map((e) => ({
          ...e,
          id: newId(),
          source: ids.get(e.source)!,
          target: ids.get(e.target)!,
        })),
    ]);
  }

  const remove = () => void flow.deleteElements({ nodes: selected, edges: edges.filter((e) => e.selected) });

  const editingValue = useMemo(
    () => ({
      editing,
      start: setEditing,
      finish: (id: string, label: string | null) => {
        setEditing((current) => (current === id ? null : current));
        const node = flow.getNode(id);
        if (!node || label === null || label.trim() === node.data.label) return;
        remember();
        setNodes((ns) =>
          ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, label: label.trim() } } : n)),
        );
      },
    }),
    [editing, flow, remember, setNodes],
  );

  // On the window, because focus falls back to the page when an item is deleted
  // or stops being edited, and the shortcuts must go on working.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (target !== document.body && !target.closest("#board-canvas")) return;
    if (target.closest("input, textarea, select")) return;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (!command && target.closest("button, a")) return;
    // "C" opens a new task elsewhere in the app.
    if (!command && key === "c") event.stopPropagation();

    if (command && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (command && key === "y") {
      event.preventDefault();
      redo();
    } else if (command && key === "d" && selected.length > 0) {
      event.preventDefault();
      duplicate();
    } else if (one && !command && !event.shiftKey) {
      if (event.key === "Tab") {
        event.preventDefault();
        addNext(one);
      } else if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        addSibling(one);
      } else if (event.key === "F2") {
        event.preventDefault();
        setEditing(one.id);
      }
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener, true);
    return () => window.removeEventListener("keydown", listener, true);
  }, []);

  return (
    <EditingContext value={editingValue}>
      <div
        id="board-canvas"
        className="size-full"
        onDoubleClick={(event) => {
          if (!(event.target as HTMLElement).classList.contains("react-flow__pane")) return;
          const at = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
          add(kind === "MINDMAP" ? "topic" : kind === "WORKFLOW" ? "step" : "note", at);
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStart={remember}
          onSelectionDragStart={remember}
          onBeforeDelete={async () => {
            remember();
            return true;
          }}
          onConnect={(connection) => {
            if (connection.source === connection.target) return;
            remember();
            setEdges((es) =>
              addEdge(styleEdge({ ...connection, id: newId() }, flow.getNodes()), es),
            );
          }}
          onConnectEnd={(event, state) => {
            // Dropped on empty space: create the next item right there.
            if (state.toNode || !state.fromNode || !("clientX" in event)) return;
            const source = flow.getNode(state.fromNode.id);
            if (!source) return;
            const at = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
            const from = (state.fromHandle?.id ?? "b") as Side;
            const to = ({ t: "b", b: "t", l: "r", r: "l" } as const)[from];
            const topic = source.data.shape === "topic";
            add(topic ? "topic" : "step", at, {
              source: source.id,
              from,
              to,
              color: topic ? source.data.color : undefined,
            });
          }}
          connectionMode={ConnectionMode.Loose}
          connectionLineType={
            kind === "MINDMAP" ? ConnectionLineType.Bezier : ConnectionLineType.SmoothStep
          }
          deleteKeyCode={["Delete", "Backspace"]}
          zoomOnDoubleClick={false}
          colorMode="dark"
          minZoom={0.1}
          maxZoom={2}
          fitView
          fitViewOptions={{ maxZoom: 1, padding: 0.3 }}
          className="[--xy-background-color:var(--background)] [--xy-edge-label-background-color:var(--background)] [--xy-edge-stroke-width:2] [--xy-edge-stroke:var(--muted-foreground)]"
        >
          <Background gap={24} />
          <Controls showInteractive={false} position="bottom-right" className="max-md:!hidden" />

          <Panel position="top-left" className="!m-3 flex max-w-[calc(100%-1.5rem)] flex-col gap-2">
            <div className="flex items-center gap-1 self-start rounded-lg border border-border bg-popover p-1 shadow-md">
              <Link
                href="/brainstorming"
                aria-label="Voltar para os projetos"
                className="flex size-8 items-center justify-center rounded-md hover:bg-muted"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <h1 className="max-w-36 truncate pr-1 text-sm font-medium sm:max-w-64">{title}</h1>
              <Status status={status} onRetry={retry} />
              <Button variant="ghost" size="icon" aria-label="Desfazer" disabled={history.undo === 0} onClick={undo}>
                <Undo2 />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Refazer" disabled={history.redo === 0} onClick={redo}>
                <Redo2 />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1 self-start rounded-lg border border-border bg-popover p-1 shadow-md">
              {(kind === "MINDMAP" ? SHAPES : [...SHAPES.slice(1), SHAPES[0]]).map((shape) => {
                const Icon = SHAPE_ICON[shape];
                return (
                  <Button
                    key={shape}
                    variant="ghost"
                    aria-label={`Adicionar ${SHAPE_LABEL[shape].toLowerCase()}`}
                    title={SHAPE_LABEL[shape]}
                    className="max-lg:size-8 max-lg:px-0"
                    onClick={() => addLoose(shape)}
                  >
                    <Icon />
                    <span className="max-lg:hidden">{SHAPE_LABEL[shape]}</span>
                  </Button>
                );
              })}
              <Button
                variant="ghost"
                aria-label="Organizar quadro"
                title="Organizar"
                className="max-lg:size-8 max-lg:px-0"
                onClick={tidy}
              >
                <WandSparkles />
                <span className="max-lg:hidden">Organizar</span>
              </Button>
            </div>
          </Panel>

          {nodes.length === 0 ? (
            <Panel position="top-center" className="pointer-events-none !top-1/2 text-center text-sm text-muted-foreground">
              Toque em uma forma acima ou dê dois cliques no quadro.
            </Panel>
          ) : null}

          {selected.length > 0 && editing === null ? (
            <Panel
              position="bottom-center"
              className="!mb-4 flex w-max max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-1 rounded-lg border border-border bg-popover p-1.5 shadow-md"
            >
              {one ? (
                <>
                  {one.data.shape !== "note" && one.data.shape !== "text" ? (
                    <Button onClick={() => addNext(one)}>
                      <Plus />
                      {one.data.shape === "topic" ? "Ramo" : "Próxima etapa"}
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="icon" aria-label="Editar texto" onClick={() => setEditing(one.id)}>
                    <Pencil />
                  </Button>
                  <select
                    aria-label="Forma"
                    value={one.data.shape}
                    onChange={(e) => change({ shape: e.target.value as Shape })}
                    className="h-8 rounded-lg border border-input bg-popover px-2 text-base md:text-sm"
                  >
                    {SHAPES.map((shape) => (
                      <option key={shape} value={shape}>
                        {SHAPE_LABEL[shape]}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <span className="px-2 text-sm text-muted-foreground">{selected.length} itens</span>
              )}
              <span className="flex" role="group" aria-label="Cor">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    aria-label={COLOR_LABEL[color]}
                    aria-pressed={selected.every((n) => n.data.color === color)}
                    onClick={() => change({ color })}
                    className="group/color flex size-8 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className="size-5 rounded-full outline-offset-2 outline-foreground group-aria-pressed/color:outline-2"
                      style={{ backgroundColor: COLOR_VALUE[color] }}
                    />
                  </button>
                ))}
              </span>
              <Button variant="ghost" size="icon" aria-label="Duplicar" onClick={duplicate}>
                <Copy />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Apagar" onClick={remove}>
                <Trash2 />
              </Button>
            </Panel>
          ) : null}

          {selectedEdge ? (
            <Panel
              position="bottom-center"
              className="!mb-4 flex items-center gap-1 rounded-lg border border-border bg-popover p-1.5 shadow-md"
            >
              <Input
                key={selectedEdge.id}
                aria-label="Texto da linha"
                placeholder="Texto da linha, ex.: Sim"
                maxLength={200}
                value={typeof selectedEdge.label === "string" ? selectedEdge.label : ""}
                onFocus={remember}
                onChange={(e) =>
                  setEdges((es) =>
                    es.map((edge) =>
                      edge.id === selectedEdge.id ? { ...edge, label: e.target.value } : edge,
                    ),
                  )
                }
              />
              <Button variant="ghost" size="icon" aria-label="Apagar linha" onClick={remove}>
                <Trash2 />
              </Button>
            </Panel>
          ) : null}
        </ReactFlow>
      </div>
    </EditingContext>
  );
}

function Status({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status === "error") {
    return (
      <button onClick={onRetry} className={cn("px-1.5 text-xs text-destructive underline")}>
        Não salvou. Tentar de novo
      </button>
    );
  }
  if (status === "conflict") {
    return (
      <button
        onClick={() => window.location.reload()}
        className="px-1.5 text-left text-xs text-destructive underline"
      >
        Editado em outra aba. Recarregar
      </button>
    );
  }
  return (
    <span role="status" className="px-1.5 text-xs text-muted-foreground">
      {status === "saving" ? "Salvando…" : "Salvo"}
    </span>
  );
}
