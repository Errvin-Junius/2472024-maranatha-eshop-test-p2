import {
  boolean,
  foreignKey,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const products = mysqlTable("products", {
  id: int("id", { unsigned: true }).autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description").notNull(),
  price: int("price", { unsigned: true }).notNull(),
  stock: int("stock", { unsigned: true }).notNull().default(0),
  imageUrl: varchar("image_url", { length: 500 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const members = mysqlTable("members", {
  id: int("id", { unsigned: true }).autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = mysqlTable(
  "orders",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    code: varchar("code", { length: 20 }).notNull().unique(),
    memberId: int("member_id", { unsigned: true }),
    customerName: varchar("customer_name", { length: 120 }).notNull(),
    customerEmail: varchar("customer_email", { length: 160 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 30 }).notNull(),
    shippingAddress: text("shipping_address").notNull(),
    subtotal: int("subtotal", { unsigned: true }).notNull(),
    shippingFee: int("shipping_fee", { unsigned: true }).notNull(),
    total: int("total", { unsigned: true }).notNull(),
    status: mysqlEnum("status", ["pending", "paid", "cancelled"])
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    paidAt: timestamp("paid_at"),
  },
  (table) => [
    foreignKey({
      name: "orders_member_fk",
      columns: [table.memberId],
      foreignColumns: [members.id],
    }),
  ]
);

export const orderItems = mysqlTable(
  "order_items",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    orderId: int("order_id", { unsigned: true }).notNull(),
    productId: int("product_id", { unsigned: true }),
    productName: varchar("product_name", { length: 120 }).notNull(),
    unitPrice: int("unit_price", { unsigned: true }).notNull(),
    qty: int("qty", { unsigned: true }).notNull(),
    lineTotal: int("line_total", { unsigned: true }).notNull(),
  },
  (table) => [
    foreignKey({
      name: "order_items_order_fk",
      columns: [table.orderId],
      foreignColumns: [orders.id],
    })
      .onDelete("cascade"),
    foreignKey({
      name: "order_items_product_fk",
      columns: [table.productId],
      foreignColumns: [products.id],
    })
      .onDelete("set null"),
  ]
);
