-- CreateEnum
CREATE TYPE "PhoneCallStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateTable
CREATE TABLE "PhoneCallSession" (
    "id" TEXT NOT NULL,
    "callSid" TEXT NOT NULL,
    "callerPhone" TEXT NOT NULL,
    "userId" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "city" TEXT,
    "state" TEXT,
    "status" "PhoneCallStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PhoneCallSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhoneCallTurn" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" "AiMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PhoneCallTurn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PhoneCallSession_callSid_key" ON "PhoneCallSession"("callSid");

-- CreateIndex
CREATE INDEX "PhoneCallSession_callerPhone_createdAt_idx" ON "PhoneCallSession"("callerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "PhoneCallSession_userId_idx" ON "PhoneCallSession"("userId");

-- CreateIndex
CREATE INDEX "PhoneCallTurn_sessionId_createdAt_idx" ON "PhoneCallTurn"("sessionId", "createdAt");

-- AddForeignKey
ALTER TABLE "PhoneCallSession" ADD CONSTRAINT "PhoneCallSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhoneCallTurn" ADD CONSTRAINT "PhoneCallTurn_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PhoneCallSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

