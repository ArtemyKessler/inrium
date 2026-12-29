-- Новий тип блоку головної. Значення enum не можна використати в тій самій транзакції.
ALTER TYPE "HomePageBlockType" ADD VALUE IF NOT EXISTS 'COMMUNITIES';
