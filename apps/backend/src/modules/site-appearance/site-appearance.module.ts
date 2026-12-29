import { Module } from '@nestjs/common';
import { SiteAppearanceController } from './site-appearance.controller';
import { SiteAppearanceService } from './site-appearance.service';

@Module({
  controllers: [SiteAppearanceController],
  providers: [SiteAppearanceService],
})
export class SiteAppearanceModule {}
