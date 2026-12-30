/*
  Warnings:

  - A unique constraint covering the columns `[socketCallId]` on the table `Call` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `socketCallId` to the `Call` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Call" ADD COLUMN     "socketCallId" TEXT NOT NULL,
ALTER COLUMN "startedAt" DROP NOT NULL,
ALTER COLUMN "startedAt" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "Call_socketCallId_key" ON "Call"("socketCallId");
