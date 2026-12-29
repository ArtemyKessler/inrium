-- Оформлення бічних смуг сайту. Singleton, дані наявних таблиць не змінює.
CREATE TABLE "SiteAppearance" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "sideBackgroundColor" TEXT NOT NULL DEFAULT '',
    "sideBackgroundImageUrl" TEXT,
    "sideBackgroundFit" TEXT NOT NULL DEFAULT 'COVER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteAppearance_pkey" PRIMARY KEY ("id")
);

INSERT INTO "SiteAppearance" ("id", "sideBackgroundColor", "sideBackgroundImageUrl", "sideBackgroundFit", "createdAt", "updatedAt")
VALUES ('main', '', NULL, 'COVER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
