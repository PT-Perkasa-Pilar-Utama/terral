CREATE TABLE "suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(20) NOT NULL,
	"name" varchar(255) NOT NULL,
	"category" varchar(50) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(50) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "ux_tar_active_pair";--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "category" varchar(50) NOT NULL;--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "code" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "materials" ADD COLUMN "category" varchar(50) NOT NULL;--> statement-breakpoint
ALTER TABLE "travel_allowance_rates" ADD COLUMN "vehicle_category_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "vehicle_category_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "length" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "width" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "height" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "volume" numeric(10, 3);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "supplier_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_suppliers_code" ON "suppliers" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_suppliers_name" ON "suppliers" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_vehicle_categories_name" ON "vehicle_categories" USING btree ("name");--> statement-breakpoint
ALTER TABLE "travel_allowance_rates" ADD CONSTRAINT "travel_allowance_rates_vehicle_category_id_vehicle_categories_id_fk" FOREIGN KEY ("vehicle_category_id") REFERENCES "public"."vehicle_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_vehicle_category_id_vehicle_categories_id_fk" FOREIGN KEY ("vehicle_category_id") REFERENCES "public"."vehicle_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_drivers_code" ON "drivers" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_tar_active_pair" ON "travel_allowance_rates" USING btree ("origin_location_id","destination_location_id","vehicle_category_id") WHERE "travel_allowance_rates"."is_active" = true;