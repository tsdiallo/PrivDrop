import { NextRequest, NextResponse } from "next/server";
import { getPublicUser, getSessionUser } from "@/lib/users-server";

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user: await getPublicUser(user.id) });
}
