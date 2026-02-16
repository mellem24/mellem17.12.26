import { pgTable, text, serial, integer, boolean, timestamp, decimal, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";
// Re-export auth models as required by the integration
export * from "./models/auth";
import { users } from "./models/auth";

// Extend the users table with application-specific fields via a separate profile table
// or just rely on the fact that we can't easily modify the auth table structure 
// without migration issues if I was using raw SQL, but Drizzle might handle it.
// However, the best practice with the Replit Auth blueprint is often to have a separate 
// profiles table or just add columns if we are sure.
// Given the blueprint instructions "The users and sessions tables are mandatory - don't drop them",
// I will create a `profiles` table to store the extra B2B info linked to the user.
// actually, I'll just use a 'users' table definition here that matches the one in models/auth
// but extends it with the extra fields we need, assuming I can alter it.
// Wait, the blueprint created `shared/models/auth.ts`. If I redefine `users` here, it might conflict.
// The blueprint `users` table has: id, email, firstName, lastName, profileImageUrl.
// I will create a `profiles` table to hold the role and business info, linked by `userId`.

export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id), // Link to auth user
  role: text("role", { enum: ["admin", "supplier", "buyer", "designer"] }).notNull().default("buyer"),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  businessName: text("business_name"),
  tin: text("tin"), // Tax Identification Number
  contactPhone: text("contact_phone"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  supplierId: text("supplier_id").notNull().references(() => users.id),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(), // stored as string in JS
  minOrderQuantity: integer("min_order_quantity").default(1),
  sku: text("sku"),
  images: text("images").array(),
  specFile: text("spec_file"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  buyerId: text("buyer_id").notNull().references(() => users.id),
  supplierId: text("supplier_id").notNull().references(() => users.id),
  status: text("status", { enum: ["new", "confirmed", "processing", "shipped", "completed", "cancelled"] }).notNull().default("new"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  designApproved: boolean("design_approved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderMessages = pgTable("order_messages", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  senderId: text("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  attachments: text("attachments").array(), 
  createdAt: timestamp("created_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull(),
  priceAtTime: decimal("price_at_time", { precision: 10, scale: 2 }).notNull(),
  metadata: jsonb("metadata").$type<{
    photos?: string[];
    notes?: string;
  }>(),
});

export const withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status", { enum: ["pending", "completed", "rejected"] }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  date: text("date").notNull(), // YYYY-MM-DD
  timeSlot: text("time_slot").notNull(), // HH:00
  status: text("status", { enum: ["pending", "confirmed", "completed", "cancelled"] }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
}));

export const withdrawalsRelations = relations(withdrawals, ({ one }) => ({
  user: one(users, {
    fields: [withdrawals.userId],
    references: [users.id],
  }),
}));

export const productsRelations = relations(products, ({ one }) => ({
  supplier: one(users, {
    fields: [products.supplierId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, {
    fields: [orders.buyerId],
    references: [users.id],
    relationName: "buyerOrders"
  }),
  supplier: one(users, {
    fields: [orders.supplierId],
    references: [users.id],
    relationName: "supplierOrders"
  }),
  items: many(orderItems),
  messages: many(orderMessages),
}));

export const orderMessagesRelations = relations(orderMessages, ({ one }) => ({
  order: one(orders, {
    fields: [orderMessages.orderId],
    references: [orders.id],
  }),
  sender: one(users, {
    fields: [orderMessages.senderId],
    references: [users.id],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

// Schemas & Types
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true, userId: true, createdAt: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, supplierId: true, createdAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, buyerId: true, supplierId: true, createdAt: true, updatedAt: true, totalAmount: true }); // Total calc on backend
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true, orderId: true, priceAtTime: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, userId: true, createdAt: true });

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

// Custom Types for API
export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.number(),
    quantity: z.number().min(1),
    metadata: z.object({
      photos: z.array(z.string()).optional(),
      notes: z.string().optional(),
    }).optional(),
  }))
});

export type CreateOrderRequest = z.infer<typeof createOrderSchema>;
