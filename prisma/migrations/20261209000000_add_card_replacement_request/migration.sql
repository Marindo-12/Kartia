-- CreateTable
CREATE TABLE "public"."CardReplacementRequest" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "replacementCardId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardReplacementRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CardReplacementRequest_cardId_status_idx" ON "public"."CardReplacementRequest"("cardId" ASC, "status" ASC);

-- CreateIndex
CREATE INDEX "CardReplacementRequest_requestedById_idx" ON "public"."CardReplacementRequest"("requestedById" ASC);

-- CreateIndex
CREATE INDEX "CardReplacementRequest_status_createdAt_idx" ON "public"."CardReplacementRequest"("status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "CardReplacementRequest_replacementCardId_key" ON "public"."CardReplacementRequest"("replacementCardId" ASC);

-- AddForeignKey
ALTER TABLE "public"."CardReplacementRequest" ADD CONSTRAINT "CardReplacementRequest_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CardReplacementRequest" ADD CONSTRAINT "CardReplacementRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CardReplacementRequest" ADD CONSTRAINT "CardReplacementRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CardReplacementRequest" ADD CONSTRAINT "CardReplacementRequest_replacementCardId_fkey" FOREIGN KEY ("replacementCardId") REFERENCES "public"."Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
