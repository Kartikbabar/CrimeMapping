-- CreateTable
CREATE TABLE "Citizen" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "password" TEXT,
    "phone" TEXT,
    "aadhar" TEXT,
    "district" TEXT NOT NULL DEFAULT 'Mumbai',
    "role" TEXT NOT NULL DEFAULT 'citizen',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Citizen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Police" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "name" TEXT,
    "password" TEXT,
    "badgeNumber" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "policeStation" TEXT,
    "rank" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'police',
    "status" TEXT NOT NULL DEFAULT 'Available',
    "specialization" TEXT[],
    "performance" JSONB,
    "pastAchievements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "disciplinaryRecord" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "rating" DOUBLE PRECISION DEFAULT 0.0,
    "isSeeded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Police_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fir" (
    "id" TEXT NOT NULL,
    "firNumber" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "policeStation" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "priority" TEXT NOT NULL DEFAULT 'Low',
    "description" TEXT NOT NULL,
    "registeredByOfficerId" TEXT,
    "registeredByOfficerName" TEXT,
    "coordinatesLat" DOUBLE PRECISION,
    "coordinatesLng" DOUBLE PRECISION,
    "isSeeded" BOOLEAN NOT NULL DEFAULT false,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "sharedWith" TEXT[],
    "nexusStatus" TEXT,
    "broadcastSeverity" TEXT,
    "broadcastAt" TIMESTAMP(3),
    "evidenceUrl" TEXT,
    "evidenceName" TEXT,
    "evidenceType" TEXT,
    "sourceComplaintId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updates" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "caseTimeline" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "evidenceVault" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "nexusChat" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "requestedAssets" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "specialistRequests" JSONB[] DEFAULT ARRAY[]::JSONB[],

    CONSTRAINT "Fir_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patrol" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "distance" TEXT,
    "vehicle" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "isSeeded" BOOLEAN NOT NULL DEFAULT false,
    "officers" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "checkpoints" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "incidents" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Patrol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bolo" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "interceptedBy" TEXT,
    "officer" TEXT,
    "interceptedAt" TIMESTAMP(3),
    "boloData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bolo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutualAidRequest" (
    "id" TEXT NOT NULL,
    "targetStation" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "requesterStation" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutualAidRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT NOT NULL,
    "citizenId" TEXT NOT NULL,
    "citizenName" TEXT,
    "district" TEXT NOT NULL,
    "policeStation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "category" TEXT NOT NULL DEFAULT 'General',
    "isMinor" BOOLEAN NOT NULL DEFAULT true,
    "landmark" TEXT,
    "coordinates" JSONB,
    "evidenceUrl" TEXT,
    "evidenceName" TEXT,
    "evidenceType" TEXT,
    "type" TEXT,
    "location" TEXT,
    "incidentTime" TIMESTAMP(3),
    "linkedFirId" TEXT,
    "assignedOfficerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updates" JSONB[] DEFAULT ARRAY[]::JSONB[],

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "policeId" TEXT NOT NULL,
    "policeName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SosAlert" (
    "id" TEXT NOT NULL,
    "citizenId" TEXT NOT NULL,
    "citizenName" TEXT,
    "district" TEXT NOT NULL,
    "location" JSONB,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SosAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Citizen_email_key" ON "Citizen"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Police_email_key" ON "Police"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Police_badgeNumber_key" ON "Police"("badgeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Fir_firNumber_key" ON "Fir"("firNumber");
