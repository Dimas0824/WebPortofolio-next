import type { Metadata, Viewport } from "next";
import type React from "react";
import "./globals.css";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Plus_Jakarta_Sans, Space_Mono } from "next/font/google";
import localFont from "next/font/local";
import { SITE_URL } from "@/lib/site-url";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_TITLE, buildJsonLd, serializeJsonLd } from "@/lib/seo";
import V2Navbar from "@/components/v2/Navbar";
import FooterV2 from "@/components/v2/FooterSectionV2";
import { NoiseLayer } from "@/components/v2/ui";
import SilkField from "@/components/v2/gl/SilkField";

// perf: hanya weight yang benar-benar dipakai (font-bold=700, font-black=900); 800 tak pernah dirender tapi ikut di-preload
const display = localFont({
  src: [
    { path: "../public/fonts/bigshoulders-700.woff2", weight: "700", style: "normal" },
    { path: "../public/fonts/bigshoulders-900.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-bigshoulders",
  display: "swap",
});
// Plus Jakarta Sans = variable font: tanpa `weight` -> 1 file untuk semua weight (dulu 3 file statis)
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-spacemono", display: "swap" });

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
    // og:image di-generate oleh app/opengraph-image.tsx (1200x630, ±60KB) -- dulu twitter:image nunjuk JPG 917KB
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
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
  themeColor: "#14303B",
  colorScheme: "dark",
};

/*
 * Skrip pra-paint (jalan sebelum first paint -> tanpa flash):
 *  data-motion="on"  gate animasi. Pengaman: dicabut bila MotionRuntime tak jalan dalam 2.5s (JS gagal) -> konten statis.
 *  data-rm           gerak-dikurangi (OS prefers-reduced-motion). ?motion=full memaksa animasi penuh (disimpan),
 *                    ?motion=auto kembali ikut OS.
 *  data-intro="seen" intro panjang hanya sekali per sesi tab; ?intro memutarnya lagi.
 */
const MOTION_GATE = `(function(){var d=document.documentElement,q=location.search,ls=null,ss=null;try{ls=localStorage;ss=sessionStorage}catch(e){}
if(ls){if(/[?&]motion=full/.test(q))ls.setItem("v2-motion","full");if(/[?&]motion=auto/.test(q))ls.removeItem("v2-motion")}
var full=ls&&ls.getItem("v2-motion")==="full";if(!full&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)d.setAttribute("data-rm","");
var seen=false;if(ss){seen=ss.getItem("v2-intro")==="1";ss.setItem("v2-intro","1")}if(/[?&]intro/.test(q))seen=false;if(seen)d.setAttribute("data-intro","seen");
d.setAttribute("data-motion","on");setTimeout(function(){if(!window.__v2motion)d.removeAttribute("data-motion")},2500)})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script id="motion-gate" dangerouslySetInnerHTML={{ __html: MOTION_GATE }} />
        {/* browser-extension shim (Urban VPN dll): strip atribut sisipan sebelum React hydrate -> nol hydration-warning. Observer lepas sendiri 5s. */}
        <script
          id="ext-attr-shim"
          dangerouslySetInnerHTML={{
            __html: `(function(){var A=["bis_skin_checked","bis_register","data-google-query-id","data-new-gr-c-s-check-loaded","data-gr-ext-installed","data-lt-installed","data-lt-tmp-id","bis_disable_all","bis_skin_checked_v2"];var P=["__processed_"];function strip(el){if(!el||el.nodeType!==1)return;var a=el.attributes;for(var i=a.length-1;i>=0;i--){var n=a[i].name,h=false;if(A.indexOf(n)>=0){h=true;}else{for(var m=0;m<P.length;m++){if(n.indexOf(P[m])===0){h=true;break;}}}if(h)el.removeAttribute(n);}}var o=new MutationObserver(function(ms){for(var i=0;i<ms.length;i++)strip(ms[i].target);});o.observe(document.documentElement,{subtree:true,attributes:true});function sw(){strip(document.documentElement);strip(document.body);var e=document.getElementsByTagName("*");for(var i=0;i<e.length;i++)strip(e[i]);}if(document.readyState!=="loading"){sw();}else{document.addEventListener("DOMContentLoaded",sw);}setTimeout(function(){o.disconnect();},5000);})();`,
          }}
        />
        {/* GA4 */}
        <GoogleAnalytics gaId="G-V8REYLFVXT" />
        {/* JSON-LD Structured Data: WebSite + Person + ProfilePage(ItemList proyek) */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildJsonLd()) }} />
      </head>
      <body>
        <div className={`${display.variable} ${sans.variable} ${mono.variable} v2-root v2-silk font-v2-body min-h-screen overflow-x-clip`}>
          <a href="#konten" className="v2-skip">Lewati ke konten</a>
          <SilkField />
          <NoiseLayer />
          <V2Navbar />
          {children}
          <FooterV2 />
        </div>
      </body>
    </html>
  );
}
