"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Save, Store, MapPin, Clock, Phone, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Settings = {
  name: string;
  slogan: string;
  address: string;
  district: string;
  city: string;
  phone: string;
  email: string | null;
  about: string;
  lat: number | null;
  lng: number | null;
  openTime: string;
  closeTime: string;
  instagram: string | null;
  whatsapp: string | null;
  loyaltyEnabled: boolean;
  loyaltyTarget: number;
  loyaltyPercent: number;
};

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const body = {
        name: form.get("name"),
        slogan: form.get("slogan"),
        address: form.get("address"),
        district: form.get("district"),
        city: form.get("city"),
        phone: form.get("phone"),
        email: form.get("email") || null,
        about: form.get("about"),
        lat: form.get("lat") ? Number(form.get("lat")) : null,
        lng: form.get("lng") ? Number(form.get("lng")) : null,
        openTime: form.get("openTime"),
        closeTime: form.get("closeTime"),
        instagram: form.get("instagram") || null,
        whatsapp: form.get("whatsapp") || null,
        loyaltyEnabled: form.get("loyaltyEnabled") === "on",
        loyaltyTarget: Number(form.get("loyaltyTarget")),
        loyaltyPercent: Number(form.get("loyaltyPercent")),
      };
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Kaydedilemedi.");
        return;
      }
      toast.success("Mağaza ayarları güncellendi.");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="animate-in pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Mağaza Ayarları
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Bu bilgiler sitede, haritada ve iletişim bölümünde görünür.
          </p>
        </div>
        <Button type="submit" disabled={saving} className="font-display uppercase tracking-wider">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Kaydet
        </Button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Genel */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
              <Store className="h-5 w-5 text-primary" /> Genel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Salon adı</Label>
              <Input id="name" name="name" required defaultValue={initial.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slogan">Slogan</Label>
              <Input id="slogan" name="slogan" defaultValue={initial.slogan} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="about">Hakkında metni</Label>
              <Textarea id="about" name="about" rows={4} defaultValue={initial.about} />
            </div>
          </CardContent>
        </Card>

        {/* Konum */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
              <MapPin className="h-5 w-5 text-primary" /> Konum
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="address">Adres</Label>
              <Input id="address" name="address" required defaultValue={initial.address} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="district">İlçe</Label>
                <Input id="district" name="district" required defaultValue={initial.district} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="city">Şehir</Label>
                <Input id="city" name="city" required defaultValue={initial.city} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="lat">Enlem (lat)</Label>
                <Input
                  id="lat"
                  name="lat"
                  type="number"
                  step="any"
                  defaultValue={initial.lat ?? ""}
                  placeholder="40.9878"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lng">Boylam (lng)</Label>
                <Input
                  id="lng"
                  name="lng"
                  type="number"
                  step="any"
                  defaultValue={initial.lng ?? ""}
                  placeholder="29.0269"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Koordinatlar OpenStreetMap üzerindeki konumu işaretler. Google Haritalar&apos;dan
              kopyalayabilirsiniz.
            </p>
          </CardContent>
        </Card>

        {/* İletişim */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
              <Phone className="h-5 w-5 text-primary" /> İletişim
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefon</Label>
              <Input id="phone" name="phone" required defaultValue={initial.phone} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">E-posta</Label>
              <Input id="email" name="email" type="email" defaultValue={initial.email ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instagram">Instagram adresi</Label>
              <Input
                id="instagram"
                name="instagram"
                type="url"
                defaultValue={initial.instagram ?? ""}
                placeholder="https://instagram.com/..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp">WhatsApp numarası</Label>
              <Input
                id="whatsapp"
                name="whatsapp"
                defaultValue={initial.whatsapp ?? ""}
                placeholder="+905xxxxxxxxx"
              />
            </div>
          </CardContent>
        </Card>

        {/* Çalışma saatleri */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
              <Clock className="h-5 w-5 text-primary" /> Salon Saatleri
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="openTime">Açılış</Label>
                <Input id="openTime" name="openTime" type="time" defaultValue={initial.openTime} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="closeTime">Kapanış</Label>
                <Input id="closeTime" name="closeTime" type="time" defaultValue={initial.closeTime} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Randevu slotları her berberin kendi programına göre açılır; bu saatler
              bilgi amaçlı sitede gösterilir.
            </p>
          </CardContent>
        </Card>

        {/* Sadakat kartı */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
              <Gift className="h-5 w-5 text-primary" /> Sadakat Kartı
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                name="loyaltyEnabled"
                defaultChecked={initial.loyaltyEnabled}
                className="h-4 w-4 accent-primary"
              />
              Sadakat kartı açık
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="loyaltyTarget">Kaç ziyarette bir</Label>
                <Input
                  id="loyaltyTarget"
                  name="loyaltyTarget"
                  type="number"
                  min={2}
                  max={50}
                  required
                  defaultValue={initial.loyaltyTarget}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="loyaltyPercent">İndirim (%)</Label>
                <Input
                  id="loyaltyPercent"
                  name="loyaltyPercent"
                  type="number"
                  min={1}
                  max={100}
                  required
                  defaultValue={initial.loyaltyPercent}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Müşteri bu kadar ziyareti tamamlayınca sonraki randevusunda indirim kullanır. %100
              yazarsanız ücretsiz olur. Ziyaretler, kartı ilk açtığınız günden itibaren sayılır.
            </p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
