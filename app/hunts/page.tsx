import type { Metadata } from "next";
import HuntBoard from "@/components/HuntBoard";

export const metadata: Metadata = {
  title: "Эрлийн самбар — Triple Trouble",
  description: "Улаанбаатарын нууц бэлгийн сэжүүрүүдийг үзэж, хай.",
};

export default function HuntsPage() {
  return <HuntBoard />;
}
