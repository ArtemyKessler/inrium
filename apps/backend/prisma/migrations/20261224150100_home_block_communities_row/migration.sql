-- Додає блок спільнот лише якщо таблиця вже заповнена і такого блоку ще немає.
-- Наявні enabled/position інших блоків не змінює.
INSERT INTO "HomePageBlock" ("id", "type", "title", "position", "enabled", "createdAt", "updatedAt")
SELECT 'home-block-communities', 'COMMUNITIES', 'Спільноти',
  COALESCE((SELECT MAX("position") FROM "HomePageBlock"), 0) + 1,
  true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "HomePageBlock")
  AND NOT EXISTS (SELECT 1 FROM "HomePageBlock" WHERE "type" = 'COMMUNITIES');
