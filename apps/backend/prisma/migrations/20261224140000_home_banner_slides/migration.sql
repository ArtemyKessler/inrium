-- Слайди банера. Старий singleton HomeBanner не видаляється: застосунок переносить його в перший слайд.
CREATE TABLE "HomeBannerSlide" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "draftDocument" JSONB NOT NULL,
    "publishedDocument" JSONB,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomeBannerSlide_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HomeBannerSlide_sortOrder_idx" ON "HomeBannerSlide"("sortOrder");
