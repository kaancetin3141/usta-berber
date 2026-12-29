"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  Plus,
  Pencil,
  Loader2,
  Clock,
  Mail,
  Phone,
  KeyRound,
  CalendarOff,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, DAY_NAMES_TR, formatDateTr, todayStr } from "@/lib/utils";

type TimeOffDTO = {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
};

type BarberDTO = {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  title: string;
  bio: string | null;
  photoUrl: string | null;
  isActive: boolean;
  commissionPercent: number;
  serviceIds: string[];
  workingDays: { dayOfWeek: number; startTime: string; endTime: string }[];
  timeOffs: TimeOffDTO[];
};

type ServiceDTO = { id: string; name: string };

export function EmployeesManager({
  barbers,
  services,
}: {
  barbers: BarberDTO[];
  services: ServiceDTO[];
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<BarberDTO | "new" | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [timeOffFor, setTimeOffFor] = React.useState<BarberDTO | null>(null);

  const save = async (payload: Record<string, unknown>, isNew: boolean) => {
    setSaving(true);
    try {
      const res = await fetch(isNew ? "/api/barbers" : `/api/barbers/${(editing as BarberDTO).id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Kaydedilemedi.");
        return false;
      }
      toast.success(isNew ? "Çalışan eklendi. Giriş bilgileri hazır." : "Çalışan güncellendi.");
      setEditing(null);
      router.refresh();
      return true;
    } catch {
      toast.error("Bağlantı hatası.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: BarberDTO) => {
    const res = await fetch(`/api/barbers/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success(b.isActive ? "Çalışan pasifleştirildi." : "Çalışan aktifleştirildi.");
      router.refresh();
    } else {
      toast.error(data.error ?? "İşlem başarısız.");
    }
  };

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Çalışanlar
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {barbers.filter((b) => b.isActive).length} aktif berber · her berberin kendi
            giriş hesabı ve programı olur
          </p>
        </div>
        <Button onClick={() => setEditing("new")} className="font-display uppercase tracking-wider">
          <Plus className="h-4 w-4" /> Yeni Çalışan
        </Button>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {barbers.map((b) => (
          <Card
            key={b.id}
            className={!b.isActive ? "border-border/40 bg-card/30 opacity-60" : "border-border/70 bg-card/60"}
          >
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <Avatar name={b.name} photoUrl={b.photoUrl} className="h-16 w-16 text-xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display truncate text-lg font-semibold uppercase tracking-wide">
                      {b.name}
                    </h2>
                    {!b.isActive && <Badge variant="muted">Pasif</Badge>}
                  </div>
                  <p className="text-sm text-primary">{b.title}</p>
                  <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" /> {b.email}
                    </p>
                    {b.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> {b.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {services
                  .filter((s) => b.serviceIds.includes(s.id))
                  .map((s) => (
                    <Badge key={s.id} variant="secondary" className="font-normal">
                      {s.name}
                    </Badge>
                  ))}
                {b.serviceIds.length === 0 && (
                  <span className="text-xs text-muted-foreground">Hizmet yetkisi yok</span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {b.workingDays
                  .sort((x, y) => x.dayOfWeek - y.dayOfWeek)
                  .map((d) => (
                    <span key={d.dayOfWeek} className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-primary" />
                      {DAY_NAMES_TR[d.dayOfWeek].slice(0, 3)} {d.startTime}–{d.endTime}
                    </span>
                  ))}
                {b.workingDays.length === 0 && "Program tanımsız"}
              </div>

              <TimeoffSection barber={b} onAdd={() => setTimeOffFor(b)} />

              <div className="mt-4 flex gap-2 border-t border-border/60 pt-4">
                <Button size="sm" variant="outline" onClick={() => setEditing(b)}>
                  <Pencil className="h-3.5 w-3.5" /> Düzenle
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(b)}>
                  {b.isActive ? "Pasifleştir" : "Aktifleştir"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <EmployeeForm
          key={editing === "new" ? "new" : editing.id}
          barber={editing === "new" ? null : editing}
          services={services}
          saving={saving}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}

      {timeOffFor && (
        <TimeoffDialog
          barber={timeOffFor}
          onClose={() => setTimeOffFor(null)}
        />
      )}
    </div>
  );
}

/** Bir berberin yaklaşan izin günleri + ekleme formu. */
function TimeoffSection({
  barber,
  onAdd,
}: {
  barber: BarberDTO;
  onAdd: () => void;
}) {
  const router = useRouter();
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const today = todayStr();

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/timeoffs/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Silinemedi.");
        return;
      }
      toast.success("İzin kaldırıldı.");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-border/60 bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <CalendarOff className="h-3.5 w-3.5 text-primary" /> İzin Günleri
        </p>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 gap-1 px-2 text-xs"
          onClick={onAdd}
        >
          <Plus className="h-3.5 w-3.5" /> İzin Ekle
        </Button>
      </div>
      <div className="mt-2 space-y-1.5">
        {barber.timeOffs.filter((t) => t.date >= today).length === 0 && (
          <p className="text-xs text-muted-foreground">Yaklaşan izin yok</p>
        )}
        {barber.timeOffs
          .filter((t) => t.date >= today)
          .map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium">
                  {formatDateTr(t.date, false)}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {t.startTime ? `${t.startTime}–${t.endTime}` : "Tam gün"}
                  </span>
                </p>
                {t.reason && (
                  <p className="truncate text-[11px] text-muted-foreground">{t.reason}</p>
                )}
              </div>
              <button
                onClick={() => remove(t.id)}
                disabled={deletingId === t.id}
                className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                aria-label="İzini kaldır"
              >
                {deletingId === t.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        İzinli sürede online randevu alınamaz.
      </p>
    </div>
  );
}

/** İzin ekleme diyaloğu: tarih + tam gün/saat aralığı + açıklama. */
function TimeoffDialog({
  barber,
  onClose,
}: {
  barber: BarberDTO;
  onClose: () => void;
}) {
  const router = useRouter();
  const [date, setDate] = React.useState("");
  const [fullDay, setFullDay] = React.useState(true);
  const [startTime, setStartTime] = React.useState("09:00");
  const [endTime, setEndTime] = React.useState("13:00");
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!date) {
      toast.error("Lütfen bir tarih seçin.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/timeoffs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: barber.id,
          date,
          fullDay,
          startTime: fullDay ? null : startTime,
          endTime: fullDay ? null : endTime,
          reason: reason.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "İzin eklenemedi.");
        return;
      }
      toast.success(
        `${barber.name} için ${formatDateTr(date, false)} tarihi izinli işaretlendi.`
      );
      if (data.conflicts > 0) {
        toast.warning(
          `Bu izinle çakışan ${data.conflicts} onaylı randevu var. Randevular sayfasından müşterilere haber verip iptal edin.`,
          { duration: 15000 }
        );
      }
      onClose();
      router.refresh();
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
          <DialogTitle>İzin günü ekle — {barber.name}</DialogTitle>
          <DialogDescription>
            İzinli günlerde o berbere online randevu verilemez. Aynı tarihe yeni
            kayıt, var olanın yerine geçer.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="timeoff-date">Tarih</Label>
            <Input
              id="timeoff-date"
              type="date"
              required
              min={todayStr()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <p className="text-sm font-medium">Tam gün izin</p>
              <p className="text-xs text-muted-foreground">
                Kapalıysa yalnızca belirli saat aralığı kapanır
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fullDay}
              onClick={() => setFullDay(!fullDay)}
              className={cn(
                "relative h-6 w-11 rounded-full transition-colors",
                fullDay ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-5 w-5 rounded-full bg-background transition-all",
                  fullDay ? "left-[22px]" : "left-0.5"
                )}
              />
            </button>
          </div>

          {!fullDay && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="timeoff-start">Başlangıç</Label>
                <Input
                  id="timeoff-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timeoff-end">Bitiş</Label>
                <Input
                  id="timeoff-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="timeoff-reason">Açıklama (isteğe bağlı)</Label>
            <Input
              id="timeoff-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={200}
              placeholder="Örn: Yıllık izin, rapor, eğitim"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={submitting} className="font-display uppercase tracking-wider">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarOff className="h-4 w-4" />}
              İzni Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EmployeeForm({
  barber,
  services,
  saving,
  onSave,
  onClose,
}: {
  barber: BarberDTO | null;
  services: ServiceDTO[];
  saving: boolean;
  onSave: (payload: Record<string, unknown>, isNew: boolean) => Promise<boolean>;
  onClose: () => void;
}) {
  const isNew = !barber;
  const [selectedServices, setSelectedServices] = React.useState<string[]>(
    barber?.serviceIds ?? []
  );
  const [days, setDays] = React.useState<Record<number, { on: boolean; start: string; end: string }>>(
    (() => {
      const init: Record<number, { on: boolean; start: string; end: string }> = {};
      for (let d = 1; d <= 6; d++) {
        const wd = barber?.workingDays.find((w) => w.dayOfWeek === d);
        init[d] = wd
          ? { on: true, start: wd.startTime, end: wd.endTime }
          : { on: false, start: "09:00", end: "18:00" };
      }
      return init;
    })()
  );

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const workingDays = Object.entries(days)
      .filter(([, v]) => v.on)
      .map(([k, v]) => ({ dayOfWeek: Number(k), startTime: v.start, endTime: v.end }));

    const payload: Record<string, unknown> = {
      name: form.get("name"),
      phone: form.get("phone") || null,
      title: form.get("title"),
      bio: form.get("bio") || null,
      photoUrl: form.get("photoUrl") || null,
      commissionPercent: Number(form.get("commissionPercent")) || 0,
      serviceIds: selectedServices,
      workingDays,
    };
    if (isNew) {
      payload.email = form.get("email");
      payload.password = form.get("password");
    }
    await onSave(payload, isNew);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "Yeni Çalışan" : "Çalışanı Düzenle"}</DialogTitle>
          <DialogDescription>
            {isNew
              ? "Çalışan için bir giriş hesabı oluşturulur; berber kendi randevularını panelinden yönetir."
              : "Hesap bilgileri, hizmet yetkileri ve çalışma programını güncelleyin."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          {/* Kimlik */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Ad Soyad</Label>
              <Input id="name" name="name" required defaultValue={barber?.name ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="title">Ünvan</Label>
              <Input
                id="title"
                name="title"
                required
                defaultValue={barber?.title ?? "Berber"}
                placeholder="Örn: Fade Uzmanı"
              />
            </div>
            {isNew ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="email">
                    <Mail className="mr-1 inline h-3.5 w-3.5" /> E-posta (giriş)
                  </Label>
                  <Input id="email" name="email" type="email" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">
                    <KeyRound className="mr-1 inline h-3.5 w-3.5" /> Başlangıç şifresi
                  </Label>
                  <Input id="password" name="password" type="text" required minLength={6} defaultValue="123456" />
                </div>
              </>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefon</Label>
              <Input id="phone" name="phone" type="tel" defaultValue={barber?.phone ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="commissionPercent">Prim oranı (%)</Label>
              <Input
                id="commissionPercent"
                name="commissionPercent"
                type="number"
                min={0}
                max={100}
                step={1}
                defaultValue={barber?.commissionPercent ?? 0}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="photoUrl">Fotoğraf adresi (isteğe bağlı)</Label>
              <Input
                id="photoUrl"
                name="photoUrl"
                type="url"
                placeholder="/img/barber-1.jpg"
                defaultValue={barber?.photoUrl ?? ""}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bio">Hakkında</Label>
            <Textarea id="bio" name="bio" defaultValue={barber?.bio ?? ""} placeholder="Müşterilere görünür kısa tanıtım" />
          </div>

          {/* Hizmet yetkileri */}
          <div>
            <Label>Yapabildiği hizmetler</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {services.map((s) => {
                const on = selectedServices.includes(s.id);
                return (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() =>
                      setSelectedServices((prev) =>
                        on ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                      )
                    }
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary/50"
                    )}
                  >
                    {on && <Check className="mr-1 inline h-3 w-3" aria-hidden />}
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Çalışma programı */}
          <div>
            <Label>Haftalık çalışma programı</Label>
            <div className="mt-2 space-y-2">
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <div key={d} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setDays((prev) => ({ ...prev, [d]: { ...prev[d], on: !prev[d].on } }))
                    }
                    className={cn(
                      "w-28 rounded-md border py-2 text-sm font-medium transition-colors",
                      days[d].on
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground"
                    )}
                  >
                    {DAY_NAMES_TR[d]}
                  </button>
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={days[d].start}
                      disabled={!days[d].on}
                      onChange={(e) =>
                        setDays((prev) => ({ ...prev, [d]: { ...prev[d], start: e.target.value } }))
                      }
                      className="w-32 disabled:opacity-40"
                    />
                    <span className="text-muted-foreground">–</span>
                    <Input
                      type="time"
                      value={days[d].end}
                      disabled={!days[d].on}
                      onChange={(e) =>
                        setDays((prev) => ({ ...prev, [d]: { ...prev[d], end: e.target.value } }))
                      }
                      className="w-32 disabled:opacity-40"
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Pazar günü sistem gereği kapalıdır. Müsait saatler bu programa göre hesaplanır.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isNew ? "Çalışanı Ekle" : "Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
