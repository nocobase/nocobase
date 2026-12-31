UPDATE `user`
SET `department_id` = (SELECT a.`department_id`
     FROM `department_assignments` a
    WHERE a.`user_id` = `user`.id AND a.`ended_at` IS NULL AND a.`is_primary` = TRUE)
WHERE kind = 'person' AND `deleted_at` IS NULL;
