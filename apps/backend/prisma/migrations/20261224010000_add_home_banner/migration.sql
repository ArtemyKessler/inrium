-- CreateTable
CREATE TABLE "HomeBanner" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT,
    "coverPositionX" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "coverPositionY" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "coverScale" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "badge" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "description" TEXT,
    "primaryButtonText" TEXT,
    "primaryButtonUrl" TEXT,
    "secondaryButtonText" TEXT,
    "secondaryButtonUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomeBanner_pkey" PRIMARY KEY ("id")
);
