import { pgTable, serial, timestamp, varchar, integer, text, numeric, index, boolean } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 保留系统表
export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表
export const users = pgTable(
	"users",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		name: varchar("name", { length: 255 }).notNull(),
		role: varchar("role", { length: 20 }).notNull(), // admin, teacher, student
		phone: varchar("phone", { length: 20 }), // 学生电话
		group_id: varchar("group_id", { length: 36 }), // 学生所属小组
		password_hash: varchar("password_hash", { length: 255 }), // 密码哈希
		route: varchar("route", { length: 1 }), // 路线: A, B, C
		avatar_url: varchar("avatar_url", { length: 1000 }), // 头像URL
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("users_role_idx").on(table.role),
		index("users_group_id_idx").on(table.group_id),
	]
);

// 小组表
export const groups = pgTable(
	"groups",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		created_by: varchar("created_by", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }), // 创建者（教师）
		route: varchar("route", { length: 1 }), // 路线: A, B, C
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("groups_created_by_idx").on(table.created_by),
		index("groups_route_idx").on(table.route),
	]
);

// 项目表
export const projects = pgTable(
	"projects",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		group_id: varchar("group_id", { length: 36 }).notNull().references(() => groups.id, { onDelete: "cascade" }),
		created_by: varchar("created_by", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }), // 创建者（学生）
		status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, analyzing, completed
		route: varchar("route", { length: 1 }), // 路线: A, B, C
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }),
	},
	(table) => [
		index("projects_status_idx").on(table.status),
		index("projects_created_at_idx").on(table.created_at),
		index("projects_group_id_idx").on(table.group_id),
		index("projects_created_by_idx").on(table.created_by),
	]
);

// 文档表
export const documents = pgTable(
	"documents",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		project_id: varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
		file_name: varchar("file_name", { length: 500 }).notNull(),
		file_key: varchar("file_key", { length: 1000 }).notNull(), // 对象存储key
		file_type: varchar("file_type", { length: 100 }).notNull(), // pdf, docx, pptx等
		file_size: integer("file_size").notNull(), // 文件大小(字节)
		uploaded_by: varchar("uploaded_by", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }), // 上传者
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("documents_project_id_idx").on(table.project_id),
		index("documents_uploaded_by_idx").on(table.uploaded_by),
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

// 评论表
export const comments = pgTable(
	"comments",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		project_id: varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
		user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }), // 评论者（教师）
		content: text("content").notNull(), // 评论内容
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("comments_project_id_idx").on(table.project_id),
		index("comments_user_id_idx").on(table.user_id),
	]
);

// 点赞表
export const likes = pgTable(
	"likes",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		user_id: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
		project_id: varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("likes_project_id_idx").on(table.project_id),
		index("likes_user_id_idx").on(table.user_id),
	]
);

// 私信表
export const messages = pgTable(
	"messages",
	{
		id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
		sender_id: varchar("sender_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
		receiver_id: varchar("receiver_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
		content: text("content").notNull(), // 消息内容
		is_read: boolean("is_read").default(false).notNull(), // 是否已读
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("messages_sender_id_idx").on(table.sender_id),
		index("messages_receiver_id_idx").on(table.receiver_id),
	]
);

// 类型导出
export type User = typeof users.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Analysis = typeof analyses.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type Message = typeof messages.$inferSelect;
