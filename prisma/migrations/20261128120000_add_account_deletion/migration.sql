-- One line per restaurant of an account its owner deleted (src/lib/account-deletions.ts):
-- the menu address, when it went, how much it had been used. No e-mail, no name.
-- IF NOT EXISTS so this stays safe to apply by hand, more than once.
CREATE TABLE IF NOT EXISTS "AccountDeletion" (
    "id" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "slug" TEXT,
    "accountCreatedAt" TIMESTAMP(3) NOT NULL,
    "published" BOOLEAN NOT NULL,
    "items" INTEGER NOT NULL,
    "images" INTEGER NOT NULL,
    "views" INTEGER NOT NULL,
    "wasPro" BOOLEAN NOT NULL,

    CONSTRAINT "AccountDeletion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AccountDeletion_deletedAt_idx" ON "AccountDeletion" ("deletedAt");
