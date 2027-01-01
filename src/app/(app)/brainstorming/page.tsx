import { BoardCard } from "@/components/boards/board-card";
import { CreateBoardDialog } from "@/components/boards/create-board-dialog";
import { getContext } from "@/lib/auth";
import { parseBoardData } from "@/lib/board";

export default async function BrainstormingPage() {
  const { db } = await getContext({ privateOnly: true });
  const boards = await db.board.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {boards.length} {boards.length === 1 ? "projeto" : "projetos"}
        </p>
        <CreateBoardDialog />
      </div>
      {boards.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Crie um projeto para montar um mapa mental, um workflow ou só soltar ideias.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {boards.map((board) => (
            <BoardCard
              key={board.id}
              id={board.id}
              title={board.title}
              kind={board.kind}
              updatedAt={board.updatedAt.toISOString()}
              data={parseBoardData(board.data)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
