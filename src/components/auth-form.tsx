"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AuthForm({
  mode,
  nextPath,
}: {
  mode: "login" | "register";
  nextPath: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const isLogin = mode === "login";

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);

    try {
      const body = isLogin
        ? {
            email: form.get("email"),
            password: form.get("password"),
          }
        : {
            name: form.get("name"),
            email: form.get("email"),
            phone: form.get("phone") || null,
            password: form.get("password"),
            password2: form.get("password2"),
          };

      if (!isLogin && body.password !== body.password2) {
        toast.error("Şifreler eşleşmiyor.");
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/auth/${isLogin ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Bir hata oluştu.");
        setLoading(false);
        return;
      }

      toast.success(isLogin ? `Hoş geldiniz, ${data.name}!` : "Hesabınız oluşturuldu!");
      const target = nextPath ?? (data.role === "CUSTOMER" ? "/hesabim" : "/panel");
      router.push(target);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası. Tekrar deneyin.");
      setLoading(false);
    }
  };

  return (
    <Card className="w-full border-border/70 bg-card/70 animate-in">
      <CardHeader className="items-center text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Scissors className="h-6 w-6" />
        </span>
        <CardTitle className="font-display mt-3 text-2xl font-bold uppercase tracking-wider">
          {isLogin ? "Giriş Yap" : "Kayıt Ol"}
        </CardTitle>
        <CardDescription>
          {isLogin
            ? "Randevularınızı görmek için giriş yapın."
            : "Ücretsiz üye olun, randevularınızı tek yerden yönetin."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Ad Soyad</Label>
              <Input id="name" name="name" required minLength={2} placeholder="Adınız Soyadınız" autoComplete="name" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <Input id="email" name="email" type="email" required placeholder="ornek@mail.com" autoComplete="email" />
          </div>
          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefon (isteğe bağlı)</Label>
              <Input id="phone" name="phone" type="tel" placeholder="05xx xxx xx xx" autoComplete="tel" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="••••••"
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </div>
          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="password2">Şifre (tekrar)</Label>
              <Input
                id="password2"
                name="password2"
                type="password"
                required
                minLength={6}
                placeholder="••••••"
                autoComplete="new-password"
              />
            </div>
          )}

          <Button type="submit" className="w-full font-display uppercase tracking-wider" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLogin ? "Giriş Yap" : "Hesap Oluştur"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          {isLogin ? (
            <>
              Hesabınız yok mu?{" "}
              <Link
                href={nextPath ? `/kayit?next=${encodeURIComponent(nextPath)}` : "/kayit"}
                className="font-medium text-primary hover:underline"
              >
                Kayıt olun
              </Link>
            </>
          ) : (
            <>
              Zaten üye misiniz?{" "}
              <Link
                href={nextPath ? `/giris?next=${encodeURIComponent(nextPath)}` : "/giris"}
                className="font-medium text-primary hover:underline"
              >
                Giriş yapın
              </Link>
            </>
          )}
        </p>

        {isLogin && (
          <div className="mt-5 rounded-md border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Demo hesaplar</strong> (şifre: 123456)
            <br />
            Sahip: sahip@ustaberber.com · Berber: mehmet@ustaberber.com ·
            Müşteri: burak@mail.com
          </div>
        )}
      </CardContent>
    </Card>
  );
}
