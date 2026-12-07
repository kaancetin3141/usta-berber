import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Kayıt Ol",
  description: "Usta Berber'a ücretsiz üye olun, randevularınızı takip edin.",
};

export default async function RegisterPage({
  searchParams,
}: PageProps<"/kayit">) {
  const user = await getSessionUser();
  const { next } = await searchParams;
  const nextPath = typeof next === "string" && next.startsWith("/") ? next : null;

  if (user) {
    redirect(nextPath ?? (user.role === "CUSTOMER" ? "/hesabim" : "/panel"));
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
        <AuthForm mode="register" nextPath={nextPath} />
      </main>
      <SiteFooter />
    </div>
  );
}
