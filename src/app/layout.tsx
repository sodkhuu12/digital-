import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PrefsProvider } from "@/components/prefs";
import { themeScript } from "@/i18n/theme-script";
import { Toaster } from "@/components/toast";
import { getLocale, getT, getTheme } from "@/i18n/server";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const title = t("Digital Business — Аялал жуулчлалын удирдлагын платформ");
  const description = t("Зочид буудал, гэр бааз, аяллын компанид зориулсан PMS, POS касс, онлайн дэлгүүр, QPay төлбөр — нэг платформд.");
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: "%s · Digital Business" },
    description,
    applicationName: "Digital Business",
    openGraph: { type: "website", siteName: "Digital Business", title, description, url: "/", locale: "mn_MN" },
    twitter: { card: "summary_large_image", title, description },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0d1a" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, theme] = await Promise.all([getLocale(), getTheme()]);
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased ${theme === "dark" ? "dark" : ""}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(theme) }} />
      </head>
      <body className="min-h-full font-sans">
        <PrefsProvider locale={locale} theme={theme}>
          <Toaster>{children}</Toaster>
        </PrefsProvider>
      </body>
    </html>
  );
}
