-- Раніше головна показувала ВСІ секції, якщо жодна не була увімкнена, тож перемикачі не діяли.
-- Тепер «усе вимкнено» означає «секцій немає». Щоб наявні сайти не спорожніли після оновлення,
-- фіксуємо в БД те, що відвідувачі вже бачили. Якщо хоч одна секція увімкнена — вибір адміністратора не чіпаємо.

-- 1. Секції «Ігри» немає в базах, створених до її появи.
INSERT INTO "HomePageBlock" ("id", "type", "title", "position", "enabled", "createdAt", "updatedAt")
SELECT 'home-block-games', 'GAMES', 'Ігрові сесії', 0,
       NOT EXISTS (SELECT 1 FROM "HomePageBlock" WHERE "enabled"),
       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "HomePageBlock")
  AND NOT EXISTS (SELECT 1 FROM "HomePageBlock" WHERE "type" = 'GAMES');

-- 2. Жодна інша секція не увімкнена → вмикаємо ті, що фактично показувались.
UPDATE "HomePageBlock"
SET "enabled" = true, "updatedAt" = CURRENT_TIMESTAMP
WHERE "type" NOT IN ('HERO', 'KITS')
  AND NOT EXISTS (SELECT 1 FROM "HomePageBlock" WHERE "enabled" AND "id" <> 'home-block-games');
