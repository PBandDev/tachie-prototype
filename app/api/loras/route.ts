import { NextResponse } from "next/server";
import { searchLoras } from "@/lib/civitai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const nsfw = url.searchParams.get("nsfw") === "1";
  try {
    const items = await searchLoras(q, nsfw);
    return NextResponse.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "search failed";
    return NextResponse.json({ items: [], error: message }, { status: 502 });
  }
}
