ALTER TABLE "travel_allowance_rates" DROP CONSTRAINT "travel_allowance_rates_vehicle_category_id_vehicle_categories_id_fk";--> statement-breakpoint
ALTER TABLE "vehicles" DROP CONSTRAINT "vehicles_vehicle_category_id_vehicle_categories_id_fk";--> statement-breakpoint
UPDATE "vehicles" SET "vehicle_category_id" = cat."id" FROM "vehicle_categories" vc, "categories" cat WHERE "vehicles"."vehicle_category_id" = vc."id" AND cat."type" = 'vehicle' AND cat."name" = vc."name";--> statement-breakpoint
UPDATE "travel_allowance_rates" SET "vehicle_category_id" = cat."id" FROM "vehicle_categories" vc, "categories" cat WHERE "travel_allowance_rates"."vehicle_category_id" = vc."id" AND cat."type" = 'vehicle' AND cat."name" = vc."name";--> statement-breakpoint
ALTER TABLE "travel_allowance_rates" ADD CONSTRAINT "travel_allowance_rates_vehicle_category_id_categories_id_fk" FOREIGN KEY ("vehicle_category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_vehicle_category_id_categories_id_fk" FOREIGN KEY ("vehicle_category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
DROP TABLE "vehicle_categories" CASCADE;
