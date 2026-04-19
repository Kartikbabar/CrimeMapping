/*
  Warnings:

  - Made the column `password` on table `Citizen` required. This step will fail if there are existing NULL values in that column.
  - Made the column `password` on table `Police` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Citizen" ALTER COLUMN "password" SET NOT NULL;

-- AlterTable
ALTER TABLE "Police" ALTER COLUMN "password" SET NOT NULL;
