import { NextRequest, NextResponse } from "next/server";
import { hasRole, isDefaultPassword } from "@/lib/admin-auth";
import { getSettingStatuses, saveSettings } from "@/lib/settings";

export async function GET(request: NextRequest) {
  if (!(await hasRole(request, "owner"))) {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  return NextResponse.json({
    groups: await getSettingStatuses(),
    defaultPassword: await isDefaultPassword(),
  });
}

export async function PUT(request: NextRequest) {
  if (!(await hasRole(request, "owner"))) {
    return NextResponse.json({ error: "Réservé au propriétaire" }, { status: 403 });
  }
  let values: Record<string, string>;
  try {
    values = ((await request.json()) as { values?: Record<string, string> }).values ?? {};
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  await saveSettings(values);
  return NextResponse.json({ groups: await getSettingStatuses() });
}
