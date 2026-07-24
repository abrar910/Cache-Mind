// GET /api/live — Mission Control's telemetry endpoint.
// Proxies the real FastAPI backend (the synthetic metrics service) and falls back to the
// built-in generator if the backend is unreachable — so the UI works with or without the
// backend and never breaks. Same MissionData shape either way; the UI is unchanged.

import { NextResponse } from "next/server";
import { buildLiveSnapshot } from "@/components/mc/live/service";

export const dynamic = "force-dynamic"; // never cache — always the live instant
export const revalidate = 0;

const BACKEND = process.env.LIVE_BACKEND_URL ?? "http://localhost:8080/api/live";

export async function GET() {
  try {
    const r = await fetch(BACKEND, { cache: "no-store", signal: AbortSignal.timeout(1500) });
    if (r.ok) {
      const data = await r.json();
      return NextResponse.json(data, { headers: { "Cache-Control": "no-store", "x-cachemind-source": "backend" } });
    }
  } catch {
    // backend down → fall through to the local synthetic generator
  }
  const snapshot = buildLiveSnapshot(Date.now() / 1000);
  return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store", "x-cachemind-source": "synthetic" } });
}
