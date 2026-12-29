"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Art3D } from "@/components/art-3d";
import { Plus, Pencil, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ItemDTO = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  barberId: string | null;
  barberName: string | null;
};

export function PortfolioManager({
  items,
  barbers,
  imageOptions,
}: {
  items: ItemDTO[];
  barbers: { id: string; name: string }[];
  imageOptions: string[];
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<ItemDTO | "new" | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [imageUrl, setImageUrl] = React.useState("");

  const openNew = () => {
    setEditing("new");
    setImageUrl(imageOptions[0]);
  };
  const openEdit = (item: ItemDTO) => {
    setEditing(item);
    setImageUrl(item.imageUrl);
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const form = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const isNew = editing === "new";
      const body = {
        title: form.get("title"),
        description: form.get("description") || null,
        imageUrl,
        barberId: form.get("barberId") || null,
      };
      const res = await fetch(isNew ? "/api/portfolio" : `/api/portfolio/${editing.id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Kaydedilemedi.");
        return;
      }
      toast.success(isNew ? "Portföy öğesi eklendi." : "Portföy güncellendi.");
      setEditing(null);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ItemDTO) => {
    const res = await fetch(`/api/portfolio/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Öğe silindi.");
      router.refresh();
    } else {
      toast.error("Silinemedi.");
    }
  };

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Portföy
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length} çalışma · müşteri sitesindeki galeride görünür
          </p>
        </div>
        <Button onClick={openNew} className="font-display uppercase tracking-wider">
          <Plus className="h-4 w-4" /> Yeni Çalışma
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <div
            key={p.id}
            className="group relative overflow-hidden rounded-lg border border-border/60"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.imageUrl} alt={p.title} className="aspect-square w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/95 to-transparent p-3 pt-8">
              <p className="font-display truncate text-sm font-semibold uppercase tracking-wide">
                {p.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {p.barberName ?? "Atanmadı"}
              </p>
            </div>
            <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8"
                onClick={() => openEdit(p)}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="destructive"
                className="h-8 w-8"
                onClick={() => remove(p)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-16 text-center text-muted-foreground">
            <Art3D name="makine" />
            <p className="text-sm">Henüz portföy çalışması yok.</p>
          </div>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? "Yeni Portföy Çalışması" : "Çalışmayı Düzenle"}
            </DialogTitle>
            <DialogDescription>
              Hazır görsellerden seçin veya kendi görsel adresinizi girin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Başlık</Label>
              <Input
                id="title"
                name="title"
                required
                minLength={2}
                defaultValue={editing !== "new" && editing ? editing.title : ""}
                placeholder="Örn: Keskin Skin Fade"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Açıklama</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={editing !== "new" && editing ? editing.description ?? "" : ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="barberId">Berber</Label>
              <Select
                id="barberId"
                name="barberId"
                defaultValue={editing !== "new" && editing ? editing.barberId ?? "" : ""}
              >
                <option value="">Atanmadı</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Görsel seçici */}
            <div className="space-y-2">
              <Label>Görsel</Label>
              <div className="grid max-h-44 grid-cols-4 gap-2 overflow-y-auto rounded-md border border-border p-2">
                {imageOptions.map((url) => (
                  <button
                    type="button"
                    key={url}
                    onClick={() => setImageUrl(url)}
                    className={`overflow-hidden rounded-md border-2 transition-colors ${
                      imageUrl === url ? "border-primary" : "border-transparent hover:border-border"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="veya görsel adresi: https://…"
                required
              />
            </div>

            {imageUrl && (
              <div className="overflow-hidden rounded-md border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Önizleme" className="max-h-40 w-full object-cover" />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={saving || !imageUrl}>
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
