import type { Metadata } from "next";
import { Inter, Nunito } from "next/font/google";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PYCDC Staff Portal",
    template: "%s · PYCDC",
  },
  description:
    "Staff portal for Pulong Yantok Child Development Center — child profiles, activities, and program insights.",
  icons: { icon: "/logo.jpeg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${nunito.variable}`}>{children}</body>
    </html>
  );
}
