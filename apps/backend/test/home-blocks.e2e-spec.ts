import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { UserRole } from '@prisma/client';
import { createLoggedInUser, resetDatabase } from './support/factories';
import { createTestApp, TestContext } from './support/test-app';

const MIGRATION = readFileSync(
  join(__dirname, '../prisma/migrations/20261224020100_home_blocks_visibility/migration.sql'),
  'utf8',
);

describe('Секції головної (/api/home-blocks)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    ctx.rateLimit.resetAll();
  });

  const publicTypes = async () =>
    (await ctx.client().get('/api/home-blocks')).data<Array<{ type: string }>>().map((b) => b.type);

  const runMigration = async () => {
    const statements = MIGRATION.replace(/^--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
    expect(statements).toHaveLength(2);
    for (const sql of statements) await ctx.prisma.$executeRawUnsafe(sql);
  };

  it('перемикач зберігається в БД і одразу впливає на публічний список', async () => {
    const block = await ctx.prisma.homePageBlock.create({ data: { type: 'HELP', title: 'Довідка', enabled: true } });
    const editor = (await createLoggedInUser(ctx, { role: UserRole.EDITOR })).client;
    expect(await publicTypes()).toEqual(['HELP']);

    expect((await editor.patch(`/api/home-blocks/${block.id}`, { enabled: false })).status).toBe(200);
    expect((await ctx.prisma.homePageBlock.findUnique({ where: { id: block.id } }))?.enabled).toBe(false);
    expect(await publicTypes()).toEqual([]);
  });

  describe('міграція видимості', () => {
    it('усі вимкнено → вмикає видимі секції та додає «Ігри», але не HERO/KITS', async () => {
      await ctx.prisma.homePageBlock.createMany({
        data: (['HERO', 'KITS', 'LATEST_NEWS', 'HELP'] as const).map((type, i) => ({ type, title: type, position: i + 1, enabled: false })),
      });
      await runMigration();
      expect(await publicTypes()).toEqual(['GAMES', 'LATEST_NEWS', 'HELP']);
      await runMigration();
      expect(await ctx.prisma.homePageBlock.count()).toBe(5);
    });

    it('вибір адміністратора не змінює', async () => {
      await ctx.prisma.homePageBlock.createMany({
        data: [
          { type: 'LATEST_NEWS', title: 'Новини', position: 1, enabled: true },
          { type: 'HELP', title: 'Довідка', position: 2, enabled: false },
        ],
      });
      await runMigration();
      expect(await publicTypes()).toEqual(['LATEST_NEWS']);
    });

    it('порожня таблиця лишається порожньою (її заповнить seed)', async () => {
      await runMigration();
      expect(await ctx.prisma.homePageBlock.count()).toBe(0);
    });
  });
});
