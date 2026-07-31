ALTER TABLE "customers" ADD COLUMN "category_id" uuid;--> statement-breakpoint
UPDATE "customers" SET "category_id" = "categories"."id" FROM "categories" WHERE "categories"."type" = 'customer' AND "categories"."name" = "customers"."category";--> statement-breakpoint
ALTER TABLE "customers" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customers" DROP COLUMN "category";--> statement-breakpoint
ALTER TABLE "materials" ADD COLUMN "category_id" uuid;--> statement-breakpoint
UPDATE "materials" SET "category_id" = "categories"."id" FROM "categories" WHERE "categories"."type" = 'material' AND "categories"."name" = "materials"."category";--> statement-breakpoint
ALTER TABLE "materials" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materials" DROP COLUMN "category";--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "category_id" uuid;--> statement-breakpoint
UPDATE "suppliers" SET "category_id" = "categories"."id" FROM "categories" WHERE "categories"."type" = 'supplier' AND "categories"."name" = "suppliers"."category";--> statement-breakpoint
ALTER TABLE "suppliers" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suppliers" DROP COLUMN "category";
