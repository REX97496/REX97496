import { pgTable, serial, timestamp, varchar, integer, text, numeric, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 保留系统表
export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 项目表
export const projects = pgTable(
	"projects",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		group_name: varchar("group_name", { length: 255 }).notNull(),
		status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, analyzing, completed
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }),
	},
	(table) => [
		index("projects_status_idx").on(table.status),
		index("projects_created_at_idx").on(table.created_at),
	]
);

// 文档表
export const documents = pgTable(
	"documents",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		project_id: varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
		file_name: varchar("file_name", { length: 255 }).notNull(),
		file_key: varchar("file_key", { length: 500 }).notNull(), // 对象存储key
		file_type: varchar("file_type", { length: 50 }).notNull(), // pdf, docx, pptx等
		file_size: integer("file_size").notNull(), // 文件大小(字节)
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("documents_project_id_idx").on(table.project_id),
	]
);

// 分析结果表
export const analyses = pgTable(
	"analyses",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		project_id: varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
		document_id: varchar("document_id", { length: 36 }).notNull().references(() => documents.id, { onDelete: "cascade" }),
		scientific_score: numeric("scientific_score", { precision: 5, scale: 2 }).notNull(), // 科学性评分 (0-100)
		division_score: numeric("division_score", { precision: 5, scale: 2 }).notNull(), // 分工合理性评分 (0-100)
		accuracy_score: numeric("accuracy_score", { precision: 5, scale: 2 }).notNull(), // 准确性评分 (0-100)
		innovation_score: numeric("innovation_score", { precision: 5, scale: 2 }).notNull(), // 创新性评分 (0-100)
		total_score: numeric("total_score", { precision: 5, scale: 2 }).notNull(), // 总分 (0-100)
		analysis_content: text("analysis_content").notNull(), // 详细分析内容
		suggestions: text("suggestions"), // 改进建议
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("analyses_project_id_idx").on(table.project_id),
		index("analyses_document_id_idx").on(table.document_id),
	]
);

// 类型导出
export type Project = typeof projects.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Analysis = typeof analyses.$inferSelect;
