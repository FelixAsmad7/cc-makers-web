import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "C&C Makers (Create & Connect) — Custom 3D Printing and NFC in Adelaide",
  description:
    "Create the physical. Connect the digital. Explore custom keychains, magnets, coasters and NFC products in 3D, try your brand colours and request a quote from C&C Makers in Adelaide.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}
