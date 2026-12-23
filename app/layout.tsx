import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Saira, Share_Tech_Mono } from "next/font/google";
import "./globals.css";
import PwaInit from "./pwa-init";
import SiteAnalytics from "./_components/SiteAnalytics";

// Chakra Petch's squared-off forms read like gauge markings; Saira stays
// readable for the long analysis text; Share Tech Mono is the LCD readout.
const chakra = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const saira = Saira({
  variable: "--font-saira",
  subsets: ["latin"],
});

const shareTech = Share_Tech_Mono({
  variable: "--font-sharetech",
  subsets: ["latin"],
  weight: "400",
});

// Shared /c/<id> links need absolute URLs for their OG images. Preview
// deployments get VERCEL_URL; production falls back to the real domain.
const siteUrl = process.env.VERCEL_ENV === "production"
  ? "https://www.motormind.nz"
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

const description =
  "Paste a Trade Me or Facebook car listing. Get the red flags, a price check and what to ask the seller. Free, no sign-up.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Motormind — NZ Car Buying Copilot",
  description,
  // The picture comes from opengraph-image.tsx
  openGraph: {
    title: "Is this car worth your money?",
    description,
    siteName: "Motormind",
    locale: "en_NZ",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  manifest: "/manifest.json",
  icons: {
    apple: "/apple-touch-icon.png",
  },
  // iPhone "Add to Home Screen" reads these, not the manifest
  appleWebApp: {
    capable: true,
    title: "Motormind",
    // "black", not translucent: translucent slides the sticky masthead
    // under the notch
    statusBarStyle: "black",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b151b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${chakra.variable} ${saira.variable} ${shareTech.variable} h-full antialiased`}
    >
      <head>
        {/* Android Chrome's install offer can fire before React loads; park
            it so the share card's Install button can still use it */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__mmInstallPrompt=e;});",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <PwaInit />
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
