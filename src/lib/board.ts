import { z } from "zod";
import type { BoardKind } from "@/generated/prisma/client";

export const SHAPES = ["topic", "step", "decision", "terminal", "note", "text"] as const;
export type Shape = (typeof SHAPES)[number];

export const SHAPE_LABEL: Record<Shape, string> = {
  topic: "Ideia",
  step: "Etapa",
  decision: "Decisão",
  terminal: "Início ou fim",
  note: "Nota",
  text: "Texto",
};

export const COLORS = ["gray", "purple", "blue", "green", "yellow", "red"] as const;
export type Color = (typeof COLORS)[number];

export const COLOR_LABEL: Record<Color, string> = {
  gray: "Cinza",
  purple: "Roxo",
  blue: "Azul",
  green: "Verde",
  yellow: "Amarelo",
  red: "Vermelho",
};

/** One source for the canvas, the swatches and the previews. */
export const COLOR_VALUE: Record<Color, string> = {
  gray: "oklch(0.62 0.02 275)",
  purple: "oklch(0.64 0.19 291)",
  blue: "oklch(0.65 0.14 240)",
  green: "oklch(0.7 0.15 155)",
  yellow: "oklch(0.83 0.16 95)",
  red: "oklch(0.66 0.2 25)",
};

export const KIND_LABEL: Record<BoardKind, string> = {
  MINDMAP: "Mapa mental",
  WORKFLOW: "Workflow",
  BLANK: "Quadro livre",
};

export const MAX_BOARD_CHARS = 1_000_000;

const coordinate = z.number().finite();
const id = z.string().min(1).max(64);

/** What is stored: only what is needed to redraw the board. */
export const boardDataSchema = z.object({
  nodes: z
    .array(
      z.object({
        id,
        x: coordinate,
        y: coordinate,
        w: coordinate.optional(),
        h: coordinate.optional(),
        label: z.string().max(4000),
        shape: z.enum(SHAPES),
        color: z.enum(COLORS),
      }),
    )
    .max(2000),
  edges: z
    .array(
      z.object({
        id,
        source: id,
        target: id,
        from: z.enum(["t", "r", "b", "l"]),
        to: z.enum(["t", "r", "b", "l"]),
        label: z.string().max(200).optional(),
      }),
    )
    .max(4000),
});

export type BoardData = z.infer<typeof boardDataSchema>;
export type BoardNode = BoardData["nodes"][number];
export type BoardEdge = BoardData["edges"][number];

export function parseBoardData(raw: string): BoardData {
  try {
    return boardDataSchema.parse(JSON.parse(raw));
  } catch {
    return { nodes: [], edges: [] };
  }
}

export function initialData(kind: BoardKind, title: string): BoardData {
  if (kind === "MINDMAP") {
    return {
      nodes: [{ id: "root", x: 0, y: 0, label: title, shape: "topic", color: "purple" }],
      edges: [],
    };
  }
  if (kind === "WORKFLOW") {
    return {
      nodes: [
        { id: "start", x: 0, y: 0, label: "Início", shape: "terminal", color: "green" },
        { id: "first", x: -10, y: 110, label: "Primeira etapa", shape: "step", color: "gray" },
      ],
      edges: [{ id: "start-first", source: "start", target: "first", from: "b", to: "t" }],
    };
  }
  return { nodes: [], edges: [] };
}
