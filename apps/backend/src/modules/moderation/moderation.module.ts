import { Module } from '@nestjs/common';
import { AdminActionsModule } from '../admin-actions/admin-actions.module';
import { GamesModule } from '../games/games.module';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

@Module({
  imports: [GamesModule, AdminActionsModule],
  controllers: [ModerationController],
  providers: [ModerationService],
})
export class ModerationModule {}
