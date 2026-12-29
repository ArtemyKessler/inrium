import { createTestApp, TestContext } from './support/test-app';
import { resetDatabase } from './support/factories';

describe('Головна (/api/home)', () => {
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

  it('віддає спільноти й лічильник серед реальних полів головної', async () => {
    await ctx.prisma.community.create({
      data: { name: 'Гральний клуб', slug: 'club', description: 'Опис', isPublished: true },
    });
    await ctx.prisma.community.create({
      data: { name: 'Чернетка', slug: 'draft-club', description: 'Прихована', isPublished: false },
    });

    const data = (await ctx.client().get('/api/home')).data<{
      communities: Array<{ slug: string; name: string }>;
      stats: { communities: number };
      latestNews: unknown[];
      games: unknown[];
    }>();

    expect(data.communities.map((item) => item.slug)).toEqual(['club']);
    expect(data.stats.communities).toBe(1);
    expect(Array.isArray(data.latestNews)).toBe(true);
    expect(Array.isArray(data.games)).toBe(true);
  });
});
