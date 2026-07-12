import { NextRequest, NextResponse } from "next/server";
import { getSecret } from "@/lib/settings";
import { syncSupplierCosts } from "@/lib/sync";

// Synchronisation PLANIFIÉE des coûts fournisseurs. À appeler par un cron
// externe (crontab, Vercel Cron, Routine…) avec le secret configuré :
//   curl -X POST "https://ton-domaine/api/cron/sync-suppliers?secret=…"
// Le secret se définit dans Back office → Intégrations API (CRON_SECRET).

export async function POST(request: NextRequest) {
  const secret = await getSecret("CRON_SECRET");
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET non configuré (Back office → Intégrations API)" },
      { status: 503 },
    );
  }
  const provided =
    request.nextUrl.searchParams.get("secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  if (provided !== secret) {
    return NextResponse.json({ error: "Secret invalide" }, { status: 401 });
  }
  return NextResponse.json({ report: await syncSupplierCosts() });
}
