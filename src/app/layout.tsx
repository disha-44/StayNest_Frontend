import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/layout/app-providers";
import { getSiteUrl, siteSeoConfig, toAbsoluteUrl } from "@/lib/config/seo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: siteSeoConfig.defaultTitle,
    template: siteSeoConfig.titleTemplate,
  },
  description: siteSeoConfig.defaultDescription,
  openGraph: {
    type: "website",
    locale: siteSeoConfig.locale,
    siteName: siteSeoConfig.siteName,
    title: siteSeoConfig.defaultTitle,
    description: siteSeoConfig.defaultDescription,
    images: [
      {
        url: toAbsoluteUrl(siteSeoConfig.defaultOgImage),
        width: 1200,
        height: 900,
        alt: siteSeoConfig.defaultOgImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteSeoConfig.defaultTitle,
    description: siteSeoConfig.defaultDescription,
    images: [toAbsoluteUrl(siteSeoConfig.defaultOgImage)],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
