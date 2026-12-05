import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4, Noto_Sans_Bengali, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AiChat from "@/components/AiChat";
import AdminTrigger from "@/components/AdminTrigger";
import CookieBanner from "@/components/CookieBanner";
import { I18nProvider } from "@/lib/i18n/provider";
import { DICT } from "@/lib/i18n/dict";
import { getLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/auth";
import { siteUrl } from "@/lib/constants";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Source_Serif_4({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const bn = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bn", display: "swap" });
const hi = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-hi", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "LaunchProof - Test your idea. Earn your first customers.", template: "%s | LaunchProof" },
  description: "A pre-launch product validation and early-access marketplace for Indian founders and buyers.",
  openGraph: { title: "LaunchProof", description: "Validate before you invest. Build what people actually want.", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1F2B47" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const profile = user ? await ensureProfile(supabase, user) : null;
  return (
    <html lang={locale} className={`${sans.variable} ${display.variable} ${bn.variable} ${hi.variable}`}>
      <body className="min-h-screen">
        <I18nProvider locale={locale} messages={DICT[locale]}>
          <Header user={user ? { id: user.id, name: profile?.full_name ?? "" } : null} />
          <main>{children}</main>
          <Footer />
          <AiChat isFounder={profile?.role === "founder"} loggedIn={!!user} />
          <CookieBanner />
          <AdminTrigger />
        </I18nProvider>
      </body>
    </html>
  );
}
