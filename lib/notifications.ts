import { Prisma } from "@prisma/client";

export async function createNotification(
  db: Prisma.TransactionClient,
  input: {
    userId: string;
    type: string;
    title: string;
    message: string;
    link?: string;
    metadata?: Prisma.JsonObject;
  },
) {
  return db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link,
      metadata: input.metadata,
    },
  });
}
