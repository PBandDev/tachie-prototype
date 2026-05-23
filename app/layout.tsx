import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tachie — cast any character on Civitai",
  description:
    "Prototype: turn the Civitai LoRA catalog into a cast list. Search LoRAs, fill a scene, recast with a new actor.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
