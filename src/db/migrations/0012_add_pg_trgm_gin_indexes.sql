CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_customers_name_trgm" ON "customers" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_drivers_name_trgm" ON "drivers" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_locations_name_trgm" ON "locations" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_vehicles_plate_number_trgm" ON "vehicles" USING gin (replace("plate_number", ' ', '') gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_work_orders_work_order_number_trgm" ON "work_orders" USING gin ("work_order_number" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_work_orders_display_number_trgm" ON "work_orders" USING gin ("display_number" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_work_orders_delivery_note_number_trgm" ON "work_orders" USING gin ("delivery_note_number" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ix_work_orders_delivery_order_number_trgm" ON "work_orders" USING gin ("delivery_order_number" gin_trgm_ops);
