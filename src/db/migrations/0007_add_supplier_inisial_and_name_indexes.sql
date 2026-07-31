ALTER TABLE "suppliers" ADD COLUMN "inisial" varchar(50) DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_drivers_name" ON "drivers" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_locations_name" ON "locations" USING btree ("name");