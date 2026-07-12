import { NextRequest, NextResponse } from "next/server";
import { hasRole } from "@/lib/admin-auth";
import { syncSupplierCosts } from "@/lib/sync";

// Synchronisation manuelle des coûts fournisseurs (bouton du back office).

export async function POST(request: NextRequest) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  return NextResponse.json({ report: await syncSupplierCosts() });
}
