import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Triple Trouble — Улаанбаатарын нууц бэлэг",
  description:
    "Улаанбаатарын хаа нэгтээ нуугдсан бэлгийг сэжүүрээр нь олоорой. Хоёр долоо хоног тутам шинэ нууц бэлэг.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
