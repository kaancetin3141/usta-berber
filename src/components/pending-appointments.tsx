"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";

type Item = { id: string; title: string; detail: string };

/** Saati geçmiş ama sonucu işaretlenmemiş randevular: kazanca girmezler. */
export function PendingAppointments({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  const mark = async (id: string, status: "COMPLETED" | "NO_SHOW") => {
    setBusy(id);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        toast.error((await res.json()).error ?? "Kaydedilemedi.");
        return;
      }
      toast.success(status === "COMPLETED" ? "Tamamlandı, kazanca eklendi." : "Gelmedi olarak işaretlendi.");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <ul className="divide-y divide-border/60">
      {items.map((i) => (
        <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate text-sm font-medium">{i.title}</p>
            <p className="text-xs text-muted-foreground">{i.detail}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={busy === i.id} onClick={() => mark(i.id, "COMPLETED")}>
              <Check className="h-3.5 w-3.5" /> Tamamlandı
            </Button>
            <Button size="sm" variant="ghost" disabled={busy === i.id} onClick={() => mark(i.id, "NO_SHOW")}>
              <UserX className="h-3.5 w-3.5" /> Gelmedi
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
