import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { db } from "@/lib/db";

// Module Clients : liste avec agrégats (commandes, total dépensé) pour la
// segmentation simple. Les montants ne comptent que les commandes encaissées.

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const users = await db.user.findMany({
    include: {
      addresses: { where: { isDefault: true }, take: 1 },
      _count: { select: { reviews: true, wishlist: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Commandes rattachées par compte OU par e-mail (commandes invité).
  const orders = await db.order.findMany({
    where: { status: { in: ["paid", "shipped", "delivered"] } },
    select: { userId: true, custEmail: true, totalEur: true },
  });

  const customers = users.map((u) => {
    const mine = orders.filter(
      (o) => o.userId === u.id || o.custEmail.toLowerCase() === u.email,
    );
    const spent = mine.reduce((sum, o) => sum + o.totalEur, 0);
    const home = u.addresses[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      createdAt: u.createdAt.toISOString(),
      city: home?.city ?? null,
      country: home?.country ?? null,
      orderCount: mine.length,
      totalSpentEur: Math.round(spent * 100) / 100,
      reviewCount: u._count.reviews,
      wishlistCount: u._count.wishlist,
    };
  });

  customers.sort((a, b) => b.totalSpentEur - a.totalSpentEur);
  return NextResponse.json({ customers });
}
