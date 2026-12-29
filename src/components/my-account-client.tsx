"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Art3D } from "@/components/art-3d";
import {
  CalendarDays,
  Clock,
  Scissors,
  History,
  Loader2,
  CalendarPlus,
  CircleCheck,
  CircleX,
  UserX,
  Check,
  Star,
  MessageSquareText,
  RotateCcw,
  Gift,
  Hourglass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDateTr, formatPriceTRY, hasStarted, STATUS_LABELS } from "@/lib/utils";
import type { LoyaltyCard } from "@/lib/loyalty";

type Appt = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  notes: string | null;
  serviceName: string;
  barberName: string;
  rebookHref: string | null;
};

type Waiting = { id: string; date: string; serviceName: string; barberName: string };

const STATUS_BADGE: Record<string, { variant: "success" | "warning" | "destructive" | "muted"; icon: React.ReactNode }> = {
  CONFIRMED: { variant: "warning", icon: <CircleCheck className="h-3.5 w-3.5" /> },
  COMPLETED: { variant: "success", icon: <Check className="h-3.5 w-3.5" /> },
  CANCELLED: { variant: "destructive", icon: <CircleX className="h-3.5 w-3.5" /> },
  NO_SHOW: { variant: "muted", icon: <UserX className="h-3.5 w-3.5" /> },
};

type ReviewInfo = { rating: number; comment: string | null };

export function MyAccountClient({
  upcoming,
  past,
  stats,
  reviewByAppointment,
  loyalty,
  waitlist,
}: {
  upcoming: Appt[];
  past: Appt[];
  stats: { completedCount: number; totalSpent: number; upcomingCount: number };
  reviewByAppointment: Record<string, ReviewInfo>;
  loyalty: LoyaltyCard | null;
  waitlist: Waiting[];
}) {
  const router = useRouter();
  const [cancelId, setCancelId] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);
  const [reviewing, setReviewing] = React.useState<Appt | null>(null);

  const confirmCancel = async () => {
    if (!cancelId) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/appointments/${cancelId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "İptal edilemedi.");
        return;
      }
      toast.success("Randevunuz iptal edildi.");
      setCancelId(null);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setCancelling(false);
    }
  };

  const leaveWaitlist = async (id: string) => {
    try {
      const res = await fetch(`/api/waitlist/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error((await res.json()).error ?? "Sıradan çıkılamadı.");
        return;
      }
      toast.success("Bekleme listesinden çıktınız.");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    }
  };

  return (
    <div className="mt-8">
      {loyalty && <LoyaltyPanel card={loyalty} />}

      {/* İstatistikler */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<CalendarDays className="h-5 w-5" />}
          label="Yaklaşan randevu"
          value={String(stats.upcomingCount)}
        />
        <StatCard
          icon={<History className="h-5 w-5" />}
          label="Tamamlanan ziyaret"
          value={String(stats.completedCount)}
        />
        <StatCard
          icon={<CircleCheck className="h-5 w-5" />}
          label="Toplam harcama"
          value={formatPriceTRY(stats.totalSpent)}
        />
      </div>

      {waitlist.length > 0 && (
        <section className="mt-8 rounded-lg border border-border/70 bg-card/60 p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-semibold uppercase tracking-wide">
            <Hourglass className="h-5 w-5 text-primary" /> Bekleme listem
          </h2>
          <ul className="mt-2 divide-y divide-border/70 text-sm">
            {waitlist.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="font-medium">{formatDateTr(w.date)}</span>
                  <span className="block text-muted-foreground">
                    {w.serviceName} · {w.barberName}
                  </span>
                </span>
                <Button size="sm" variant="outline" onClick={() => leaveWaitlist(w.id)}>
                  Sıradan Çık
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Tabs defaultValue="upcoming" className="mt-8">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="upcoming" className="flex-1 sm:flex-none">
            <CalendarDays className="h-4 w-4" /> Yaklaşan ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="flex-1 sm:flex-none">
            <History className="h-4 w-4" /> Geçmiş ({past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-3">
          {upcoming.length === 0 ? (
            <EmptyState
              text="Yaklaşan randevunuz yok."
              action={
                <Button asChild className="font-display uppercase tracking-wider">
                  <Link href="/randevu">
                    <CalendarPlus className="h-4 w-4" /> Randevu Al
                  </Link>
                </Button>
              }
            />
          ) : (
            upcoming.map((a) => (
              <AppointmentCard
                key={a.id}
                appt={a}
                review={null}
                onCancel={() => setCancelId(a.id)}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-3">
          {past.length === 0 ? (
            <EmptyState text="Henüz geçmiş randevunuz yok." />
          ) : (
            past.map((a) => (
              <AppointmentCard
                key={a.id}
                appt={a}
                review={reviewByAppointment[a.id] ?? null}
                onReview={() => setReviewing(a)}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Değerlendirme diyaloğu */}
      {reviewing && (
        <ReviewDialog
          appt={reviewing}
          onClose={() => setReviewing(null)}
          onDone={() => {
            setReviewing(null);
            router.refresh();
          }}
        />
      )}

      {/* İptal onayı */}
      <Dialog open={!!cancelId} onOpenChange={(o) => !o && setCancelId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Randevuyu iptal et</DialogTitle>
            <DialogDescription>
              Randevunuzu iptal etmek istediğinizden emin misiniz? Bu işlem geri
              alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelId(null)} disabled={cancelling}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={confirmCancel} disabled={cancelling}>
              {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <CircleX className="h-4 w-4" />}
              Evet, İptal Et
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LoyaltyPanel({ card }: { card: LoyaltyCard }) {
  const prize = card.percent === 100 ? "ücretsiz randevu" : `%${card.percent} indirim`;
  return (
    <section className="mb-4 rounded-lg border border-primary/40 bg-primary/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2 text-lg font-semibold uppercase tracking-wide">
          <Gift className="h-5 w-5 text-primary" /> Sadakat kartım
        </h2>
        <span className="text-sm text-muted-foreground">
          {card.stamps} / {card.target}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-hidden>
        {Array.from({ length: card.target }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border",
              i < card.stamps
                ? "border-primary bg-primary text-primary-foreground"
                : "border-dashed border-border text-muted-foreground"
            )}
          >
            {i < card.stamps ? <Scissors className="h-4 w-4" /> : <span className="text-xs">{i + 1}</span>}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {card.rewards > 0
          ? `${card.rewards} ödülünüz hazır: ${prize}. Randevu alırken onay adımında kullanabilirsiniz.`
          : `${card.target - card.stamps} ziyaret sonra ${prize} kazanırsınız.`}
      </p>
      {card.rewards > 0 && (
        <Button asChild size="sm" className="mt-3">
          <Link href="/randevu">
            <CalendarPlus className="h-4 w-4" /> Ödülle Randevu Al
          </Link>
        </Button>
      )}
    </section>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card className="border-border/70 bg-card/60">
      <CardContent className="flex items-center gap-4 p-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/15 text-primary">
          {icon}
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="font-display mt-0.5 text-2xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function AppointmentCard({
  appt,
  review,
  onCancel,
  onReview,
}: {
  appt: Appt;
  review: ReviewInfo | null;
  onCancel?: () => void;
  onReview?: () => void;
}) {
  const badge = STATUS_BADGE[appt.status] ?? STATUS_BADGE.CONFIRMED;
  return (
    <Card className="border-border/70 bg-card/60">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-semibold uppercase tracking-wide">
                {appt.serviceName}
              </h3>
              <Badge variant={badge.variant} className="gap-1">
                {badge.icon}
                {STATUS_LABELS[appt.status]}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatDateTr(appt.date)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {appt.startTime} – {appt.endTime}
              </span>
              <span className="flex items-center gap-1.5">
                <Scissors className="h-4 w-4 text-primary" />
                {appt.barberName}
              </span>
            </div>
            {appt.notes && (
              <p className="mt-2.5 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
                Notunuz: {appt.notes}
              </p>
            )}
            {review && (
              <div className="mt-2.5 rounded-md border border-primary/30 bg-primary/5 px-3 py-2">
                <p className="flex items-center gap-1.5 text-xs font-medium">
                  <span className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-3.5 w-3.5",
                          i < review.rating ? "fill-primary text-primary" : "text-muted"
                        )}
                      />
                    ))}
                  </span>
                  Değerlendirmeniz
                </p>
                {review.comment && (
                  <p className="mt-1 text-xs text-muted-foreground">{review.comment}</p>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2.5">
            <span
              className={cn(
                "font-display text-xl font-semibold",
                appt.status === "CANCELLED" ? "text-muted-foreground line-through" : "text-primary"
              )}
            >
              {formatPriceTRY(appt.price)}
            </span>
            {onCancel && appt.status === "CONFIRMED" && !hasStarted(appt.date, appt.startTime) && (
              <Button size="sm" variant="outline" onClick={onCancel} className="text-destructive hover:bg-destructive/10">
                İptal Et
              </Button>
            )}
            {onReview && appt.status === "COMPLETED" && !review && (
              <Button size="sm" variant="outline" onClick={onReview} className="border-primary/50 text-primary hover:bg-primary/10">
                <Star className="h-3.5 w-3.5" /> Değerlendir
              </Button>
            )}
            {onReview && appt.rebookHref && (
              <Button size="sm" variant="outline" asChild>
                <Link href={appt.rebookHref}>
                  <RotateCcw className="h-3.5 w-3.5" /> Yeniden Al
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Tamamlanan randevu için yıldız + yorum formu. */
function ReviewDialog({
  appt,
  onClose,
  onDone,
}: {
  appt: Appt;
  onClose: () => void;
  onDone: () => void;
}) {
  const [rating, setRating] = React.useState(5);
  const [hover, setHover] = React.useState(0);
  const [comment, setComment] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: appt.id,
          rating,
          comment: comment.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Değerlendirme kaydedilemedi.");
        return;
      }
      toast.success("Değerlendirmeniz için teşekkürler!");
      onDone();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Randevunuzu değerlendirin</DialogTitle>
          <DialogDescription>
            {appt.serviceName} · {appt.barberName} · {formatDateTr(appt.date, false)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRating(i)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(0)}
                className="rounded-md p-1 transition-transform hover:scale-110"
                aria-label={`${i} yıldız`}
              >
                <Star
                  className={cn(
                    "h-9 w-9 transition-colors",
                    i <= (hover || rating)
                      ? "fill-primary text-primary"
                      : "text-muted-foreground/40"
                  )}
                />
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {RATING_LABELS[(hover || rating)]}
          </p>
          <div className="space-y-1.5">
            <label
              htmlFor="review-comment"
              className="flex items-center gap-1.5 text-sm font-medium"
            >
              <MessageSquareText className="h-4 w-4 text-primary" /> Deneyiminizi paylaşın (isteğe bağlı)
            </label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Kesim, ilgi, ortam... kısaca bahsedin"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Vazgeç
          </Button>
          <Button onClick={submit} disabled={submitting} className="font-display uppercase tracking-wider">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
            Gönder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const RATING_LABELS: Record<number, string> = {
  1: "Beğenmedim",
  2: "İdare eder",
  3: "İyi",
  4: "Çok iyi",
  5: "Mükemmel",
};

function EmptyState({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">
      <Art3D name="berber" />
      <p className="text-sm">{text}</p>
      {action}
    </div>
  );
}
