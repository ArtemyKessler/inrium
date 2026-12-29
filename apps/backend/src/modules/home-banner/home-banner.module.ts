import { Module } from '@nestjs/common';
import { HomeBannerController } from './home-banner.controller';
import { HomeBannerService } from './home-banner.service';

@Module({
  controllers: [HomeBannerController],
  providers: [HomeBannerService],
})
export class HomeBannerModule {}
