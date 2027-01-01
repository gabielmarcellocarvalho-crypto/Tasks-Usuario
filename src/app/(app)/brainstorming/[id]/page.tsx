import { notFound } from "next/navigation";
import { BoardEditor } from "@/components/boards/board-editor";
import { getContext } from "@/lib/auth";
import { parseBoardData } from "@/lib/board";

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await getContext({ privateOnly: true });
  const { id } = await params;
  const board = await db.board.findUnique({ where: { id } });
  if (!board) notFound();

  return (
    // Cancels the page padding: the canvas uses everything below the top bar.
    <div className="-mx-4 -my-5 h-[calc(100dvh-3.5rem)] md:-mx-6 md:-my-6">
      <BoardEditor
        key={board.id}
        id={board.id}
        title={board.title}
        kind={board.kind}
        version={board.version}
        data={parseBoardData(board.data)}
      />
    </div>
  );
}
