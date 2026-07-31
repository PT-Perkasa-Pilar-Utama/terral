-- Custom SQL migration file, put your code below! --
DO $$
DECLARE
    old_id uuid;
    new_id uuid;
BEGIN
    -- Get ID of the old category
    SELECT id INTO old_id FROM "categories" WHERE "type" = 'material' AND "name" = 'JASA ANGKUT';
    -- Get ID of the new category if it exists
    SELECT id INTO new_id FROM "categories" WHERE "type" = 'material' AND "name" = 'JASA ANGKUT (TRUCKING ONLY)';

    IF old_id IS NOT NULL THEN
        IF new_id IS NOT NULL THEN
            -- Both exist, update materials pointing to old_id to point to new_id
            UPDATE "materials" SET "category_id" = new_id WHERE "category_id" = old_id;
            -- Delete the old category
            DELETE FROM "categories" WHERE "id" = old_id;
        ELSE
            -- Only old exists, just rename it
            UPDATE "categories" SET "name" = 'JASA ANGKUT (TRUCKING ONLY)' WHERE "id" = old_id;
        END IF;
    END IF;
END $$;