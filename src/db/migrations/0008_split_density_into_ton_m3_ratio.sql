ALTER TABLE "work_order_volumes" ADD COLUMN "density_tons" numeric(6, 3);--> statement-breakpoint
ALTER TABLE "work_order_volumes" ADD COLUMN "density_m3" numeric(6, 3);--> statement-breakpoint
UPDATE "work_order_volumes" SET "density_tons" = "density", "density_m3" = 1 WHERE "density_tons" IS NULL;--> statement-breakpoint
ALTER TABLE "work_order_volumes" ALTER COLUMN "density_tons" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "work_order_volumes" ALTER COLUMN "density_m3" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "work_order_volumes" DROP COLUMN "density";
