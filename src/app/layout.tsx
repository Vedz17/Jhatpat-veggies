import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title:
    "Zatpat Veggies | Fresh Chopped Vegetables & Ready-to-Cook Kits in Navi Mumbai",
  description:
    "Order triple RO-washed chopped vegetables (Methi, Shepu, Bhindi, Gawar) and Maharashtrian Ready-to-Cook kits (Bharli Vangi, Bharli Bhendi, Vanga Bharit) in Nerul, Seawoods, Vashi & Kharghar. Free delivery above ₹100.",
  keywords: [
    "Zatpat Veggies",
    "fresh chopped vegetables Navi Mumbai",
    "ready to cook vegetables Nerul",
    "Bharli Vangi kit",
    "Bharli Bhendi",
    "sorted methi online",
    "chireli bhindi",
    "hyperlocal vegetable delivery",
  ],
  openGraph: {
    title: "Zatpat Veggies — Farm-Sorted, Precision-Chopped Daily Produce",
    description:
      "Harvested 5:00 AM, triple RO-washed, and prepped fresh in Navi Mumbai. Zero preservatives & free delivery ≥ ₹100.",
    type: "website",
    locale: "en_IN",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "GroceryStore",
  name: "Zatpat Veggies",
  description:
    "Hyperlocal fresh-cut, sorted, and ready-to-cook Maharashtrian vegetables delivered daily in Navi Mumbai.",
  areaServed: ["Nerul", "Seawoods", "Vashi", "Kharghar"],
  priceRange: "₹38 - ₹180",
  telephone: "+91-8446766766",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${inter.variable} ${jetbrains.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#FBFBF9] text-[#141815]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
