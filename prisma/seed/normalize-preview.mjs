import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const requests = await db.returnRequest.findMany({
    include: { order: { select: { deliveredAt: true } } },
    orderBy: { createdAt: "asc" },
  });
  for (let index = 0; index < requests.length; index += 1) {
    const request = requests[index];
    if (!request.order.deliveredAt) {
      throw new Error(`Retour sans livraison : ${request.id}`);
    }
    const createdAt = new Date(request.order.deliveredAt.getTime() + (3 + (index % 10)) * 86_400_000);
    await db.returnRequest.update({
      where: { id: request.id },
      data: { createdAt, updatedAt: createdAt },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
