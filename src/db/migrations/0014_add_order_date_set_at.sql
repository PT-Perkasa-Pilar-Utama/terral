ALTER TABLE "work_orders" ADD COLUMN "order_date_set_at" timestamp with time zone;--> statement-breakpoint
UPDATE "work_orders" SET "order_date_set_at" = "created_at" WHERE "order_date_set_at" IS NULL;
