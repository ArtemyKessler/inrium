import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AdminActionType, GameEventType, GameReviewStatus, GameStatus, type Game, type Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminActionsService } from '../admin-actions/admin-actions.service';
import type { UserPublic } from '../auth/types/auth-response.type';
import { GameEventsService } from '../games/game-events.service';
import { countConducted } from '../games/game-review';
import { PUBLIC_GAME_STATUSES } from '../games/game-visibility';
import type { PageQueryDto } from './dto/page-query.dto';

const QUEUE_WHERE = {
  status: { in: PUBLIC_GAME_STATUSES },
  OR: [
    { reviewStatus: GameReviewStatus.PENDING },
    { reviewStatus: GameReviewStatus.APPROVED, changedAfterReview: true },
  ],
} satisfies Prisma.GameWhereInput;

/** Рішення модератора про ігри. Власні ігри модератор не перевіряє. */
@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: GameEventsService,
    private readonly actions: AdminActionsService,
  ) {}

  async summary() {
    return { games: await this.prisma.game.count({ where: QUEUE_WHERE }) };
  }

  async gameQueue({ page = 1, limit = 20 }: PageQueryDto) {
    const [games, total] = await Promise.all([
      this.prisma.game.findMany({
        where: QUEUE_WHERE,
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          coverImageUrl: true,
          status: true,
          reviewStatus: true,
          changedAfterReview: true,
          maxPlayers: true,
          startsAt: true,
          updatedAt: true,
          master: { select: { id: true, displayName: true, avatarUrl: true } },
          gameSystem: { select: { id: true, slug: true, title: true } },
        },
        // Спершу ті, що чекають найдовше.
        orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.game.count({ where: QUEUE_WHERE }),
    ]);
    const items = await Promise.all(
      games.map(async (game) => ({ ...game, conductedGames: await countConducted(this.prisma, game.master.id) })),
    );
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** Випускає гру на сайт або підтверджує текст, змінений після перевірки. */
  async approveGame(id: string, user: UserPublic, seenUpdatedAt: string) {
    await this.decide(id, user, async (tx, game) => {
      const isNew = game.reviewStatus === GameReviewStatus.PENDING;
      if (!PUBLIC_GAME_STATUSES.includes(game.status) || !(isNew || game.changedAfterReview)) {
        throw new ConflictException('Ця гра вже не чекає на перевірку.');
      }
      if (game.updatedAt.getTime() !== new Date(seenUpdatedAt).getTime()) {
        throw new ConflictException('Гру щойно змінили. Оновіть сторінку й перегляньте її ще раз.');
      }
      if (isNew && game.startsAt && game.startsAt < new Date()) {
        throw new ConflictException('Дата гри вже минула. Поверніть її майстру, щоб він вказав нову.');
      }

      await tx.game.update({
        where: { id },
        data: { reviewStatus: GameReviewStatus.APPROVED, reviewReason: null, changedAfterReview: false },
      });
      if (isNew) await this.events.record(tx, { type: GameEventType.GAME_APPROVED, game, actor: user });
      await this.log(tx, AdminActionType.GAME_APPROVED, user, game);
    });
  }

  /** Повертає гру майстру в чернетки: нова публікація знову потрапить у чергу. */
  async returnGame(id: string, user: UserPublic, reason: string) {
    await this.decide(id, user, async (tx, game) => {
      if (!PUBLIC_GAME_STATUSES.includes(game.status) || game.reviewStatus !== GameReviewStatus.PENDING) {
        throw new ConflictException('Ця гра вже не чекає на перевірку.');
      }
      await tx.game.update({
        where: { id },
        data: { status: GameStatus.DRAFT, reviewStatus: GameReviewStatus.RETURNED, reviewReason: reason },
      });
      await this.events.record(tx, { type: GameEventType.GAME_RETURNED, game, actor: user, note: reason });
      await this.log(tx, AdminActionType.GAME_RETURNED, user, game, reason);
    });
  }

  private async decide(
    id: string,
    user: UserPublic,
    action: (tx: Prisma.TransactionClient, game: Game) => Promise<void>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM "Game" WHERE id = ${id} FOR UPDATE`;
      const game = await tx.game.findUnique({ where: { id } });
      if (!game) throw new NotFoundException('Гру не знайдено');
      if (game.masterId === user.id) throw new ForbiddenException('Власну гру має перевірити інший модератор.');
      await action(tx, game);
    });
  }

  private log(tx: Prisma.TransactionClient, type: AdminActionType, user: UserPublic, game: Game, reason?: string) {
    return this.actions.record(tx, {
      type,
      actorId: user.id,
      target: { type: 'GAME', id: game.id, title: game.title },
      reason,
    });
  }
}
