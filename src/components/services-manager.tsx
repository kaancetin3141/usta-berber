"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Loader2, Clock, Scissors, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPriceTRY } from "@/lib/utils";

type ServiceDTO = {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  price: number;
  isActive: boolean;
  appointmentCount: number;
  barberCount: number;
};

export function ServicesManager({ services }: { services: ServiceDTO[] }) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<ServiceDTO | "new" | null>(null);
  const [saving, setSaving] = React.useState(false);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const form = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const body = {
        name: form.get("name"),
        description: form.get("description") || null,
        durationMin: Number(form.get("durationMin")),
        price: Number(form.get("price")),
      };
      const isNew = editing === "new";
      const res = await fetch(isNew ? "/api/services" : `/api/services/${editing.id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Kaydedilemedi.");
        return;
      }
      toast.success(isNew ? "Hizmet eklendi." : "Hizmet güncellendi.");
      setEditing(null);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: ServiceDTO) => {
    const res = await fetch(`/api/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    if (res.ok) {
      toast.success(s.isActive ? "Hizmet pasifleştirildi." : "Hizmet aktifleştirildi.");
      router.refresh();
    } else {
      toast.error("İşlem başarısız.");
    }
  };

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Hizmetler
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {services.length} hizmet · fiyatlar müşteriye bu sırayla görünür
          </p>
        </div>
        <Button onClick={() => setEditing("new")} className="font-display uppercase tracking-wider">
          <Plus className="h-4 w-4" /> Yeni Hizmet
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {services.map((s) => (
          <Card
            key={s.id}
            className={!s.isActive ? "border-border/40 bg-card/30 opacity-60" : "border-border/70 bg-card/60"}
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                    {s.name}
                  </h2>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                    {s.description}
                  </p>
                </div>
                <span className="font-display text-lg font-semibold text-primary">
                  {formatPriceTRY(s.price)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="secondary" className="gap-1">
                  <Clock className="h-3 w-3" /> {s.durationMin} dk
                </Badge>
                <Badge variant="outline" className="gap-1 font-normal">
                  <Users className="h-3 w-3" /> {s.barberCount} berber
                </Badge>
                <Badge variant="outline" className="gap-1 font-normal">
                  <Scissors className="h-3 w-3" /> {s.appointmentCount} randevu
                </Badge>
                {!s.isActive && <Badge variant="muted">Pasif</Badge>}
              </div>
              <div className="mt-4 flex gap-2 border-t border-border/60 pt-4">
                <Button size="sm" variant="outline" onClick={() => setEditing(s)}>
                  <Pencil className="h-3.5 w-3.5" /> Düzenle
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(s)}>
                  {s.isActive ? "Pasifleştir" : "Aktifleştir"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? "Yeni Hizmet" : "Hizmeti Düzenle"}
            </DialogTitle>
            <DialogDescription>
              Fiyat ve süre, randevu slotlarının uzunluğunu belirler.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Hizmet adı</Label>
              <Input
                id="name"
                name="name"
                required
                minLength={2}
                defaultValue={editing !== "new" && editing ? editing.name : ""}
                placeholder="Örn: Saç Kesimi"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Açıklama</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={editing !== "new" && editing ? editing.description ?? "" : ""}
                placeholder="Kısa açıklama (müşteriye görünür)"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="durationMin">Süre (dakika)</Label>
                <Input
                  id="durationMin"
                  name="durationMin"
                  type="number"
                  required
                  min={5}
                  max={480}
                  step={5}
                  defaultValue={editing !== "new" && editing ? editing.durationMin : 30}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">Fiyat (₺)</Label>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  required
                  min={0}
                  step={10}
                  defaultValue={editing !== "new" && editing ? editing.price : 200}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Kaydet
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
