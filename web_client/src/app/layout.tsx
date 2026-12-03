import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth/auth-context";
import { StoreProvider } from "@/store/provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RedHope — Organization & Blood Coordination Portal",
  description:
    "Blood bank, hospital, and NGO coordination platform for inventory, donors, and emergency blood requests.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <StoreProvider>
          <TooltipProvider>
            <Suspense fallback={null}>
              <AuthProvider>{children}</AuthProvider>
            </Suspense>
            <Toaster position="top-right" closeButton />
          </TooltipProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
