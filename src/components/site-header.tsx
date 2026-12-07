import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SiteHeaderClient } from "@/components/site-header-client";

export async function SiteHeader() {
  const [user, settings] = await Promise.all([
    getSessionUser(),
    prisma.shopSettings.findUnique({ where: { id: "main" } }),
  ]);
  return <SiteHeaderClient user={user} shopName={settings?.name ?? "Usta Berber"} />;
}
