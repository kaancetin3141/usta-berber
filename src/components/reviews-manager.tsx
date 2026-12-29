"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Art3D } from "@/components/art-3d";
import { Star, Trash2, EyeOff, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ReviewDTO = {
  id: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  createdAt: string;
  customerName: string;
  barberName: string;
  serviceName: string | null;
};

type BarberStat = { id: string; name: string; avg: number; count: number };

export function ReviewsManager({
  reviews,
  barberStats,
}: {
  reviews: ReviewDTO[];
  barberStats: BarberStat[];
}) {
  const router = useRouter();
  const [deleting, setDeleting] = React.useState<ReviewDTO | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  const toggleHidden = async (r: ReviewDTO) => {
    setBusy(r.id);
    try {
      const res = await fetch(`/api/reviews/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: !r.isHidden }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Güncellenemedi.");
        return;
      }
      toast.success(r.isHidden ? "Yorum yayına alındı." : "Yorum gizlendi.");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusy(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(deleting.id);
    try {
      const res = await fetch(`/api/reviews/${deleting.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Silinemedi.");
        return;
      }
      toast.success("Yorum silindi.");
      setDeleting(null);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusy(null);
    }
  };

  const visibleCount = reviews.filter((r) => !r.isHidden).length;
  const avg =
    reviews.filter((r) => !r.isHidden).length > 0
      ? reviews
          .filter((r) => !r.isHidden)
          .reduce((s, r) => s + r.rating, 0) /
        reviews.filter((r) => !r.isHidden).length
      : 0;

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Yorumlar
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {visibleCount} yayınlanmış · {reviews.length - visibleCount} gizli yorum ·
            genel ortalama{" "}
            <span className="font-semibold text-primary">{avg.toFixed(1)}</span>
          </p>
        </div>
      </div>

      {/* Berber bazlı puan özeti */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {barberStats.map((b) => (
          <Card key={b.id} className="border-border/70 bg-card/60">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Avatar name={b.name} className="h-10 w-10 text-xs" />
                <div>
                  <p className="text-sm font-semibold">{b.name}</p>
                  <p className="text-xs text-muted-foreground">{b.count} değerlendirme</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-primary text-primary" />
                <span className="font-display text-xl font-semibold">
                  {b.count > 0 ? b.avg.toFixed(1) : "—"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Yorum listesi */}
      <div className="mt-6 space-y-3">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-16 text-center text-muted-foreground">
            <Art3D name="kalpler" />
            <p className="text-sm">Henüz müşteri değerlendirmesi yok.</p>
            <p className="text-xs">
              Tamamlanan randevularda müşterilere &quot;Değerlendir&quot; düğmesi görünür.
            </p>
          </div>
        ) : (
          reviews.map((r) => (
            <Card
              key={r.id}
              className={cn(
                "border-border/70 bg-card/60",
                r.isHidden && "opacity-60"
              )}
            >
              <CardContent className="flex flex-wrap items-start justify-between gap-3 p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-4 w-4",
                            i < r.rating ? "fill-primary text-primary" : "text-muted"
                          )}
                        />
                      ))}
                    </span>
                    <span className="text-sm font-semibold">{r.customerName}</span>
                    <span className="text-xs text-muted-foreground">
                      → {r.barberName}
                      {r.serviceName ? ` · ${r.serviceName}` : ""}
                    </span>
                    {r.isHidden && <Badge variant="muted">Gizli</Badge>}
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString("tr-TR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleHidden(r)}
                    disabled={busy === r.id}
                  >
                    {busy === r.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : r.isHidden ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                    {r.isHidden ? "Yayınla" : "Gizle"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleting(r)}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Silme onayı */}
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yorumu sil</DialogTitle>
            <DialogDescription>
              Bu yorum kalıcı olarak silinir; müşterinin randevusu yeniden
              değerlendirilebilir hale gelir. Devam etmek istiyor musunuz?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={!!busy}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={!!busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Evet, Sil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
