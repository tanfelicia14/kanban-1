ALTER TYPE "public"."task_status" ADD VALUE 'backlog' BEFORE 'todo';--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "assignee" text;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "is_innovation" boolean DEFAULT false NOT NULL;