UPDATE contracts
SET "department_id" = (SELECT u."department_id"
     FROM "user" u
    WHERE u.id = COALESCE(contracts."owner_id", contracts."created_by_id")
      AND u.kind = 'person' AND u."deleted_at" IS NULL)
WHERE "department_id" IS NULL;
