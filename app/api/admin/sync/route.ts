import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { syncSupplierCosts } from "@/lib/sync";

// Synchronisation manuelle des coûts fournisseurs (bouton du back office).

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.json({ report: await syncSupplierCosts() });
}
