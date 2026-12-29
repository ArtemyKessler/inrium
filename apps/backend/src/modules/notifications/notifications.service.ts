import { Injectable } from '@nestjs/common';
import type { GameEvent, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { notificationPath } from './notification-path';

export interface NotifyInput {
  event: GameEvent;
  gameTitle: string;
  recipientIds: string[];
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async notify(tx: Prisma.TransactionClient, input: NotifyInput): Promise<void> {
    const { event, gameTitle, recipientIds } = input;
    if (!recipientIds.length) return;
    await tx.notification.createMany({
      data: recipientIds.map((recipientId) => ({ recipientId, eventId: event.id, gameTitle })),
    });
  }

  async list(userId: string, page: number, take: number) {
    const where = { recipientId: userId };
    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        select: {
          id: true,
          gameTitle: true,
          readAt: true,
          createdAt: true,
          event: {
            select: {
              type: true,
              data: true,
              game: { select: { id: true, slug: true, status: true, masterId: true } },
              application: { select: { user: { select: { displayName: true } } } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * take,
        take,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items: rows.map(({ event, ...row }) => {
        const data = (event.data ?? {}) as Record<string, string | null | undefined>;
        return {
          ...row,
          type: event.type,
          playerName: event.application?.user.displayName ?? null,
          previousStartsAt: data.previousStartsAt ?? null,
          startsAt: data.startsAt ?? null,
          url: notificationPath(event.type, event.game, event.game.masterId === userId),
        };
      }),
      total,
      page,
      totalPages: Math.ceil(total / take),
    };
  }

  async unreadCount(userId: string) {
    return {
      count: await this.prisma.notification.count({ where: { recipientId: userId, readAt: null } }),
    };
  }

  async markRead(userId: string, ids?: string[]) {
    await this.prisma.notification.updateMany({
      where: { recipientId: userId, readAt: null, ...(ids && { id: { in: ids } }) },
      data: { readAt: new Date() },
    });
    return this.unreadCount(userId);
  }
}
