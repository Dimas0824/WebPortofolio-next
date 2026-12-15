import type { Metadata, Viewport } from "next";
import type React from "react";
import "./globals.css";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Archivo, Caveat, Plus_Jakarta_Sans } from "next/font/google";
import { SITE_URL } from "@/lib/site-url";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_TITLE, buildJsonLd, serializeJsonLd } from "@/lib/seo";
import LanyardNav from "@/components/site/LanyardNav";
import Navbar from "@/components/site/Navbar";
import Safe from "@/components/site/Safe";
import { THEME_SCRIPT } from "@/lib/theme";

// Archivo variable (wght + wdth): satu file untuk "SAMID" lebar dan judul seksi yang dipadatkan
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// tulisan tangan hanya untuk teks polaroid
const caveat = Caveat({ subsets: ["latin"], weight: ["600"], variable: "--font-caveat", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  alternates: { canonical: "/" },
  formatDetection: { email: false, address: false, telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    type: "profile",
    locale: "id_ID",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    firstName: "Irsyad",
    lastName: "Dimas",
    username: "Dimas0824",
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  icons: {
    icon: [
      { url: "/favico/favicon.ico", sizes: "any" },
      { url: "/favico/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favico/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/favico/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A1519",
  colorScheme: "dark light",
};

/*
 * Skrip pra-paint:
 *  data-motion="on"  gate animasi reveal. Pengaman: dicabut bila RevealRuntime tak jalan dalam 2.5s (JS gagal) -> konten statis.
 *  data-rm           mode statis (gambar diam, tanpa animasi). Animasi SELALU aktif (keputusan pemilik situs):
 *                    prefers-reduced-motion OS diabaikan; mode statis hanya lewat ?motion=reduced.
 */
const MOTION_GATE = `(function(){var d=document.documentElement;if(/[?&]motion=reduced/.test(location.search))d.setAttribute("data-rm","");
d.setAttribute("data-motion","on");setTimeout(function(){if(!window.__reveal)d.removeAttribute("data-motion")},2500)})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning className={`${archivo.variable} ${jakarta.variable} ${caveat.variable}`}>
      <head>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script id="motion-gate" dangerouslySetInnerHTML={{ __html: MOTION_GATE }} />
        {/* browser-extension shim (Urban VPN dll): strip atribut sisipan sebelum React hydrate -> nol hydration-warning. Observer lepas sendiri 5s. */}
        <script
          id="ext-attr-shim"
          dangerouslySetInnerHTML={{
            __html: `(function(){var A=["bis_skin_checked","bis_register","data-google-query-id","data-new-gr-c-s-check-loaded","data-gr-ext-installed","data-lt-installed","data-lt-tmp-id","bis_disable_all","bis_skin_checked_v2"];var P=["__processed_"];function strip(el){if(!el||el.nodeType!==1)return;var a=el.attributes;for(var i=a.length-1;i>=0;i--){var n=a[i].name,h=false;if(A.indexOf(n)>=0){h=true;}else{for(var m=0;m<P.length;m++){if(n.indexOf(P[m])===0){h=true;break;}}}if(h)el.removeAttribute(n);}}var o=new MutationObserver(function(ms){for(var i=0;i<ms.length;i++)strip(ms[i].target);});o.observe(document.documentElement,{subtree:true,attributes:true});function sw(){strip(document.documentElement);strip(document.body);var e=document.getElementsByTagName("*");for(var i=0;i<e.length;i++)strip(e[i]);}if(document.readyState!=="loading"){sw();}else{document.addEventListener("DOMContentLoaded",sw);}setTimeout(function(){o.disconnect();},5000);})();`,
          }}
        />
        <GoogleAnalytics gaId="G-V8REYLFVXT" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildJsonLd()) }} />
      </head>
      <body className="min-h-screen overflow-x-clip">
        <div className="site-bg" aria-hidden />
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-cta focus:px-5 focus:py-2 focus:font-bold focus:text-ink"
        >
          Lewati ke konten
        </a>
        <Safe>
          <Navbar />
        </Safe>
        <Safe>
          <LanyardNav />
        </Safe>
        {children}
      </body>
    </html>
  );
}
