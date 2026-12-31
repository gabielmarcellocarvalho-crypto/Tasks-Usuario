import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { SpaceSync } from "@/components/shell/space-sync";
import { getContext } from "@/lib/auth";

// Every screen here reads live, frequently-changing data (tasks, timers,
// notifications). Prerendering any of it would serve stale snapshots.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { central } = await getContext();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <SpaceSync central={central} />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="w-full px-4 py-5 md:px-6 md:py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
