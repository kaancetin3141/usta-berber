import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ServicesManager } from "@/components/services-manager";

export default async function PanelServicesPage() {
  await requireRolePage("OWNER");
  const services = await prisma.service.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { appointments: true, barbers: true } } },
  });

  return (
    <ServicesManager
      services={services.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        durationMin: s.durationMin,
        price: s.price,
        isActive: s.isActive,
        appointmentCount: s._count.appointments,
        barberCount: s._count.barbers,
      }))}
    />
  );
}
