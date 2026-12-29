import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmployeesManager } from "@/components/employees-manager";

export default async function PanelEmployeesPage() {
  await requireRolePage("OWNER");

  const [barbers, services] = await Promise.all([
    prisma.barber.findMany({
      omit: { commissionPercent: false },
      orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        services: { select: { serviceId: true } },
        workingDays: true,
        timeOffs: { orderBy: { date: "asc" } },
      },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <EmployeesManager
      barbers={barbers.map((b) => ({
        id: b.id,
        userId: b.user.id,
        name: b.user.name,
        email: b.user.email,
        phone: b.user.phone,
        title: b.title,
        bio: b.bio,
        photoUrl: b.photoUrl,
        isActive: b.isActive,
        commissionPercent: b.commissionPercent,
        serviceIds: b.services.map((s) => s.serviceId),
        workingDays: b.workingDays.map((w) => ({
          dayOfWeek: w.dayOfWeek,
          startTime: w.startTime,
          endTime: w.endTime,
        })),
        timeOffs: b.timeOffs.map((t) => ({
          id: t.id,
          date: t.date,
          startTime: t.startTime,
          endTime: t.endTime,
          reason: t.reason,
        })),
      }))}
      services={services.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}
