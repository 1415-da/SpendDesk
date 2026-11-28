CREATE INDEX "alerts_workspace_resolved_idx" ON "alerts" USING btree ("workspace_id","resolved_at");--> statement-breakpoint
CREATE INDEX "budgets_workspace_idx" ON "budgets" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "policy_rules_workspace_idx" ON "policy_rules" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "requests_workspace_status_created_idx" ON "requests" USING btree ("workspace_id","status","created_at");--> statement-breakpoint
CREATE INDEX "requests_workspace_type_idx" ON "requests" USING btree ("workspace_id","type");