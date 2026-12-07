import type { Metadata, Viewport } from "next";
import { Geist, Oswald } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Usta Berber — Kadıköy Berber Salonu | Online Randevu",
    template: "%s | Usta Berber",
  },
  description:
    "Kadıköy'de 1998'den beri usta işi saç kesimi, fade, sakal tıraşı ve cilt bakımı. Online randevu alın, sıra beklemeyin.",
  manifest: "/manifest.json",
  applicationName: "Usta Berber",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Usta Berber",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** İlk boyamadan ÖNCE tema sınıfını uygular (yanıp sönme engellenir). */
const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem("usta-theme");
    if (t === "light") document.documentElement.classList.remove("dark");
    else document.documentElement.classList.add("dark");
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${oswald.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          theme="system"
          position="top-center"
          richColors
          toastOptions={{ style: { fontFamily: "inherit" } }}
        />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
