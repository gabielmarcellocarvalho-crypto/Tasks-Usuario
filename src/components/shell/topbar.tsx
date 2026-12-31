import { getContext } from "@/lib/auth";
import { getLeftovers } from "@/lib/private-library";
import { MobileNav } from "@/components/shell/mobile-nav";
import { SidebarFooter } from "@/components/shell/sidebar-footer";
import { TopbarTitle } from "@/components/shell/topbar-title";
import { GlobalSearch } from "@/components/shell/global-search";
import { QuickCreate } from "@/components/shell/quick-create";
import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { ProfileMenu } from "@/components/shell/profile-menu";

export async function Topbar() {
  const { db, user, central } = await getContext();
  const notifications = await db.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-3 md:px-4">
      <MobileNav central={central} leftovers={await getLeftovers()} footer={<SidebarFooter />} />
      <TopbarTitle />

      <div className="ml-2 flex flex-1 justify-center md:ml-6 md:justify-start">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-1.5">
        {central ? null : <QuickCreate />}
        <NotificationsMenu
          notifications={notifications.map((n) => ({
            ...n,
            createdAt: n.createdAt.toISOString(),
          }))}
        />
        <ProfileMenu userName={user.name} />
      </div>
    </header>
  );
}
