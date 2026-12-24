import UranaiClient from "./UranaiClient";
import { TYPES, type TypeId } from "@/lib/uranai";

// 共有URL（/uranai?t=タイプ）から来た人には、そのタイプの結果を最初に見せる
export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const t = (await searchParams).t;
  const initialType = typeof t === "string" && t in TYPES ? (t as TypeId) : null;
  return <UranaiClient initialType={initialType} />;
}
