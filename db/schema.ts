import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const activities = sqliteTable(
  "activities",
  {
    id: text("id").primaryKey(),
    month: text("month").notNull(),
    activityDate: text("activity_date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull().default(""),
    location: text("location").notNull().default(""),
    title: text("title").notNull(),
    category: text("category").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("activities_month_date_idx").on(
      table.month,
      table.activityDate,
      table.startTime,
    ),
  ],
);

export const monthSettings = sqliteTable("month_settings", {
  month: text("month").primaryKey(),
  theme: text("theme").notNull().default("classic"),
  stationName: text("station_name").notNull().default("家在唐镇"),
  subtitle: text("subtitle")
    .notNull()
    .default("乐唐党群服务站 · 给生活加点 TANG~"),
  updatedAt: integer("updated_at").notNull(),
});

export const posterTemplates = sqliteTable("poster_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note").notNull().default("自定义模板"),
  palette: text("palette").notNull(),
  createdAt: integer("created_at").notNull(),
});
