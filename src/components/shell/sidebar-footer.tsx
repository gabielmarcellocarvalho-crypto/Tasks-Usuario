import { HermesStatusPill } from "@/components/shell/hermes-status-pill";
import { SpaceSwitcher } from "@/components/shell/space-switcher";
import { getContext } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function SidebarFooter() {
  const { user, central } = await getContext();
  const others = await prisma.user.findMany({
    where: { id: { not: user.id } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="flex flex-col gap-2">
      {central ? null : <HermesStatusPill />}
      <SpaceSwitcher userName={user.name} central={central} others={others} />
    </div>
  );
}
