import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PanelSidebar } from "@/components/panel-sidebar";
import { prisma } from "@/lib/prisma";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/giris?next=/panel");
  if (user.role === "CUSTOMER") redirect("/hesabim");

  const settings = await prisma.shopSettings.findUnique({
    where: { id: "main" },
    select: { name: true },
  });

  return (
    <div className="flex min-h-screen">
      <PanelSidebar user={user} shopName={settings?.name ?? "Usta Berber"} />
      <main className="min-w-0 flex-1 bg-background print:bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 print:max-w-none print:p-0">{children}</div>
      </main>
    </div>
  );
}
