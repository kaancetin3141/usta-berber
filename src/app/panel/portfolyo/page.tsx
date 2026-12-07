import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortfolioManager } from "@/components/portfolio-manager";

export default async function PanelPortfolioPage() {
  await requireRolePage("OWNER");

  const [items, barbers] = await Promise.all([
    prisma.portfolioItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: { barber: { include: { user: { select: { name: true } } } } },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      include: { user: { select: { name: true } } },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <PortfolioManager
      items={items.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        imageUrl: p.imageUrl,
        barberId: p.barberId,
        barberName: p.barber?.user.name ?? null,
      }))}
      barbers={barbers.map((b) => ({ id: b.id, name: b.user.name }))}
      imageOptions={["/img/cut-1.jpg","/img/cut-2.jpg","/img/cut-3.jpg","/img/cut-4.jpg","/img/cut-5.jpg","/img/cut-6.jpg","/img/beard-1.jpg","/img/beard-2.jpg","/img/beard-3.jpg","/img/beard-4.jpg","/img/interior-1.jpg","/img/interior-2.jpg","/img/interior-3.jpg","/img/interior-4.jpg","/img/barber-1.jpg","/img/barber-2.jpg","/img/barber-3.jpg","/img/barber-4.jpg"]}
    />
  );
}
