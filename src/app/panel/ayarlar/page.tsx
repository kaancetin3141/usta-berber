import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsForm } from "@/components/settings-form";

export default async function PanelSettingsPage() {
  await requireRolePage("OWNER");
  const settings = await prisma.shopSettings.findUnique({ where: { id: "main" } });

  return (
    <SettingsForm
      initial={{
        name: settings?.name ?? "",
        slogan: settings?.slogan ?? "",
        address: settings?.address ?? "",
        district: settings?.district ?? "",
        city: settings?.city ?? "",
        phone: settings?.phone ?? "",
        email: settings?.email ?? "",
        about: settings?.about ?? "",
        lat: settings?.lat ?? null,
        lng: settings?.lng ?? null,
        openTime: settings?.openTime ?? "09:00",
        closeTime: settings?.closeTime ?? "20:00",
        instagram: settings?.instagram ?? "",
        whatsapp: settings?.whatsapp ?? "",
        loyaltyEnabled: settings?.loyaltyEnabled ?? false,
        loyaltyTarget: settings?.loyaltyTarget ?? 10,
        loyaltyPercent: settings?.loyaltyPercent ?? 50,
      }}
    />
  );
}
