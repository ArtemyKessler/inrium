import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { UpdateSiteAppearanceDto } from './dto/update-site-appearance.dto';

const APPEARANCE_ID = 'main';

const PUBLIC_SELECT = {
  sideBackgroundColor: true,
  sideBackgroundImageUrl: true,
  sideBackgroundFit: true,
} as const;

@Injectable()
export class SiteAppearanceService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    return this.prisma.siteAppearance.upsert({
      where: { id: APPEARANCE_ID },
      update: {},
      create: { id: APPEARANCE_ID },
      select: PUBLIC_SELECT,
    });
  }

  async update(dto: UpdateSiteAppearanceDto) {
    await this.get();
    return this.prisma.siteAppearance.update({
      where: { id: APPEARANCE_ID },
      data: {
        ...(dto.sideBackgroundColor !== undefined && { sideBackgroundColor: dto.sideBackgroundColor }),
        ...(dto.sideBackgroundImageUrl !== undefined && {
          sideBackgroundImageUrl: dto.sideBackgroundImageUrl || null,
        }),
        ...(dto.sideBackgroundFit !== undefined && { sideBackgroundFit: dto.sideBackgroundFit }),
      },
      select: PUBLIC_SELECT,
    });
  }
}
