import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, Locale } from "@/i18n/routing";
import { Inter, Noto_Sans_Arabic, Source_Serif_4 } from "next/font/google";
import "@/app/globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatProvider } from "@/components/ChatProvider";
import { ChatWidget } from "@/components/ChatWidget";
import { CommandMenu } from "@/components/CommandMenu";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { SITE, getSiteUrl } from "@/lib/site";
import { robotsMetadata } from "@/lib/indexing";
import { openGraphAlternateLocales, openGraphLocale } from "@/lib/urls";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-noto-arabic",
  preload: false,
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-source-serif",
  preload: false,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1114" },
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: t("title"),
      template: `%s — ${SITE.name}`,
    },
    description: t("description"),
    applicationName: SITE.brand,
    authors: [{ name: SITE.name, url: getSiteUrl() }],
    creator: SITE.name,
    verification: {
      google: "ldL_qoZ9IHBsQofgasSEG2DSnZ8WNE_DKtgtJKZuwhg",
    },
    robots: robotsMetadata(),
    openGraph: {
      type: "website",
      siteName: SITE.brand,
      locale: openGraphLocale(locale),
      alternateLocale: openGraphAlternateLocales(locale),
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  const messages = await getMessages();
  const tA11y = await getTranslations({ locale, namespace: "A11y" });
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const isArabic = locale === Locale.Arabic;

  return (
    <html
      lang={locale}
      dir={isArabic ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body
        className={`${inter.variable} ${isArabic ? notoSansArabic.variable : `${sourceSerif.variable} ${inter.className}`} min-h-screen bg-background text-foreground`}
      >
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            nonce={nonce}
          >
            <a href="#main" className="skip-link">
              {tA11y("skip")}
            </a>
            <ChatProvider enabled={process.env.CHAT_ENABLED === "true"}>
              <Header actions={<CommandMenu />} />
              {children}
              <Footer />
              <ChatWidget />
            </ChatProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
