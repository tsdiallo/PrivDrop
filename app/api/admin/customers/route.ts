import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { centsToEur } from "@/lib/money";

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
  const orders = await db.order.findMany({
    where: { status: { in: ["paid", "shipped", "delivered"] } },
    select: { userId: true, custEmail: true, totalCents: true },
  });

  const customers = users.map((user) => {
    const mine = orders.filter(
      (order) =>
        order.userId === user.id || order.custEmail.toLowerCase() === user.email.toLowerCase(),
    );
    const spentCents = mine.reduce((sum, order) => sum + order.totalCents, 0);
    const home = user.addresses[0];
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      city: home?.city ?? null,
      country: home?.country ?? null,
      orderCount: mine.length,
      totalSpentEur: centsToEur(spentCents),
      reviewCount: user._count.reviews,
      wishlistCount: user._count.wishlist,
    };
  });

  customers.sort((a, b) => b.totalSpentEur - a.totalSpentEur);
  return NextResponse.json({ customers });
}
