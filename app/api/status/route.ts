import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { loadStatus } from "@/lib/data";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const result = await loadStatus();
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });
  return NextResponse.json(result.data);
}
