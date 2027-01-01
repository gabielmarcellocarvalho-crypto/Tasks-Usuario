"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { COLOR_VALUE, SHAPE_LABEL, type Color, type Shape } from "@/lib/board";
import { cn } from "@/lib/utils";

export type ItemNode = Node<{ label: string; shape: Shape; color: Color }, "item">;

/** Which item is being typed in, and how it ends. Kept out of the saved data. */
export const EditingContext = createContext<{
  editing: string | null;
  start: (id: string) => void;
  finish: (id: string, label: string | null) => void;
}>({ editing: null, start: () => {}, finish: () => {} });

const SIDES = [
  ["t", Position.Top],
  ["r", Position.Right],
  ["b", Position.Bottom],
  ["l", Position.Left],
] as const;

const SHAPE_CLASS: Record<Shape, string> = {
  topic: "rounded-full border-2 px-4 py-2",
  step: "min-h-11 min-w-32 rounded-lg border-2 px-4 py-2.5",
  decision: "min-h-24 min-w-40 px-11 py-7",
  terminal: "min-h-10 min-w-24 rounded-full border-2 px-5 py-2",
  note: "min-h-24 w-44 items-start justify-start rounded-md p-3 text-left text-black",
  text: "min-w-10 px-2 py-1",
};

export function BoardItem({ id, data, selected }: NodeProps<ItemNode>) {
  const { editing, start, finish } = useContext(EditingContext);
  const { label, shape, color } = data;
  const value = COLOR_VALUE[color];
  const fill = `color-mix(in oklab, ${value} ${color === "gray" ? 14 : 26}%, var(--card))`;
  const boxed = shape !== "text" && shape !== "decision";

  return (
    <div
      onDoubleClick={() => start(id)}
      className={cn(
        "group relative flex max-w-64 items-center justify-center text-center text-sm leading-snug",
        SHAPE_CLASS[shape],
        selected && shape !== "decision" && "outline-2 outline-offset-2 outline-ring",
      )}
      style={
        boxed
          ? { backgroundColor: shape === "note" ? value : fill, borderColor: value }
          : undefined
      }
    >
      {shape === "decision" ? (
        <svg
          className="absolute inset-0 size-full overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          <polygon
            points="50,0 100,50 50,100 0,50"
            fill={fill}
            stroke={value}
            strokeWidth={selected ? 4 : 2}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : null}

      {editing === id ? (
        <ItemEditor key={id} label={label} onFinish={(next) => finish(id, next)} />
      ) : (
        <span className="relative whitespace-pre-wrap [overflow-wrap:anywhere]">
          {label || <span className="opacity-50">{SHAPE_LABEL[shape]}</span>}
        </span>
      )}

      {SIDES.map(([side, position]) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={position}
          aria-label="Ligar a outro item"
          className={cn(
            "!size-3 !border-2 !border-background !bg-primary opacity-0 transition-opacity group-hover:opacity-100",
            selected && "opacity-100",
          )}
        />
      ))}
    </div>
  );
}

function ItemEditor({
  label,
  onFinish,
}: {
  label: string;
  onFinish: (label: string | null) => void;
}) {
  const [text, setText] = useState(label);
  const input = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);

  // A new item stays hidden until the canvas measures it, and a hidden field
  // cannot take focus: keep trying for the first few frames.
  useEffect(() => {
    let frame = 0;
    let tries = 0;
    function focus() {
      input.current?.focus({ preventScroll: true });
      if (document.activeElement !== input.current && tries++ < 30) {
        frame = requestAnimationFrame(focus);
      }
    }
    focus();
    return () => cancelAnimationFrame(frame);
  }, []);

  function finish(next: string | null) {
    if (done.current) return;
    done.current = true;
    onFinish(next);
  }

  return (
    <span className="relative grid">
      {/* Same text underneath, so the box grows as you type. */}
      <span className="invisible whitespace-pre-wrap [grid-area:1/1] [overflow-wrap:anywhere]">
        {`${text} `}
      </span>
      <textarea
        ref={input}
        rows={1}
        aria-label="Texto do item"
        value={text}
        maxLength={4000}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => finish(text)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") finish(null);
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            finish(text);
          }
        }}
        className="nodrag nopan nowheel size-full min-w-16 resize-none overflow-hidden bg-transparent text-[inherit] outline-none [grid-area:1/1] [text-align:inherit]"
      />
    </span>
  );
}
