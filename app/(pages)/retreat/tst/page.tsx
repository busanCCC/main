import type { Metadata } from "next";
import TstTeaser from "@/app/components/retreat/TstTeaser";

export const metadata: Metadata = {
  title: "2027 TST | 부산지구 CCC",
  description: "2027 부산지구 CCC TST — Stand in the Gap, 무너진 데를 막아서자. 2월 1일(월) – 5일(금), 거제 썬트리팜",
};

export default function TstRetreatPage() {
  return <TstTeaser />;
}
