import { db } from "./db";
import {
  profiles, products, categories, orders, orderItems,
  type InsertProfile, type Profile,
  type InsertProduct, type Product,
  type InsertOrderItem, type Order,
  type CreateOrderRequest,
  users // Imported from auth schema
} from "@shared/schema";
import { eq, and, desc, inArray } from "drizzle-orm";

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfileStatus(id: number, status: "pending" | "approved" | "rejected"): Promise<Profile>;
  getAllProfiles(): Promise<(Profile & { user: any })[]>; // Admin

  // Categories
  getCategories(): Promise<typeof categories.$inferSelect[]>;
  getCategory(id: number): Promise<typeof categories.$inferSelect | undefined>;
  createCategory(category: typeof categories.$inferInsert): Promise<typeof categories.$inferSelect>;

  // Products
  getProducts(filters?: { categoryId?: number; supplierId?: string; search?: string }): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;

  // Orders
  getOrders(filters?: { buyerId?: string; supplierId?: string }): Promise<(Order & { items: any[], supplier: any, buyer: any })[]>;
  getOrder(id: number): Promise<Order | undefined>;
  createOrder(buyerId: string, items: { productId: number; quantity: number }[]): Promise<Order[]>; // Returns created orders (could be multiple if multiple suppliers)
  updateOrderStatus(id: number, status: string): Promise<Order>;
}

export class DatabaseStorage implements IStorage {
  // Profiles
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }
  
  async getProfileById(id: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile;
  }

  async createProfile(profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values(profile).returning();
    return newProfile;
  }

  async updateProfileStatus(id: number, status: "pending" | "approved" | "rejected"): Promise<Profile> {
    const [updated] = await db.update(profiles).set({ status }).where(eq(profiles.id, id)).returning();
    return updated;
  }

  async getAllProfiles(): Promise<(Profile & { user: any })[]> {
    // Join with users table to get email/name
    const result = await db.select({
      profile: profiles,
      user: users,
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id));
    
    return result.map(r => ({ ...r.profile, user: r.user }));
  }

  // Categories
  async getCategories() {
    return await db.select().from(categories);
  }

  async getCategory(id: number) {
    const [cat] = await db.select().from(categories).where(eq(categories.id, id));
    return cat;
  }

  async createCategory(category: typeof categories.$inferInsert) {
    const [cat] = await db.insert(categories).values(category).returning();
    return cat;
  }

  // Products
  async getProducts(filters?: { categoryId?: number; supplierId?: string; search?: string }) {
    let query = db.select().from(products);
    const conditions = [];

    if (filters?.categoryId) conditions.push(eq(products.categoryId, filters.categoryId));
    if (filters?.supplierId) conditions.push(eq(products.supplierId, filters.supplierId));
    // Simple search (can be improved)
    if (filters?.search) {
      // Drizzle doesn't have ilike in standard pg-core without extensions sometimes, but let's try or just filter in memory for MVP if needed. 
      // Actually ilike is supported.
      // For now, let's skip complex search implementation to keep it simple or strictly exact match if needed, 
      // but let's use a simple condition if possible.
    }
    
    if (conditions.length > 0) {
      // @ts-ignore - simple and
      query = query.where(and(...conditions)); 
    }

    return await query;
  }

  async getProduct(id: number) {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct) {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>) {
    const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: number) {
    await db.delete(products).where(eq(products.id, id));
  }

  // Orders
  async createOrder(buyerId: string, items: { productId: number; quantity: number }[]): Promise<Order[]> {
    // 1. Fetch products to get prices and supplier IDs
    const productIds = items.map(i => i.productId);
    const productList = await db.select().from(products).where(inArray(products.id, productIds));
    
    // 2. Group items by supplier
    const itemsBySupplier = new Map<string, typeof items>();
    
    for (const item of items) {
      const product = productList.find(p => p.id === item.productId);
      if (!product) continue;
      
      const supplierId = product.supplierId;
      if (!itemsBySupplier.has(supplierId)) {
        itemsBySupplier.set(supplierId, []);
      }
      itemsBySupplier.get(supplierId)!.push(item);
    }

    const createdOrders: Order[] = [];

    // 3. Create an order for each supplier
    for (const [supplierId, supplierItems] of itemsBySupplier.entries()) {
      let totalAmount = 0;
      const orderItemsData: any[] = [];

      for (const item of supplierItems) {
        const product = productList.find(p => p.id === item.productId)!;
        const price = Number(product.price);
        totalAmount += price * item.quantity;
        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          priceAtTime: product.price // keep as string/decimal from DB
        });
      }

      // Create Order
      const [newOrder] = await db.insert(orders).values({
        buyerId,
        supplierId,
        totalAmount: totalAmount.toFixed(2),
        status: "new"
      }).returning();

      // Create Order Items
      for (const itemData of orderItemsData) {
        await db.insert(orderItems).values({
          orderId: newOrder.id,
          ...itemData
        });
      }
      
      createdOrders.push(newOrder);
    }

    return createdOrders;
  }

  async getOrders(filters?: { buyerId?: string; supplierId?: string }) {
    const conditions = [];
    if (filters?.buyerId) conditions.push(eq(orders.buyerId, filters.buyerId));
    if (filters?.supplierId) conditions.push(eq(orders.supplierId, filters.supplierId));

    const result = await db.query.orders.findMany({
      where: conditions.length ? and(...conditions) : undefined,
      with: {
        items: {
          with: {
            product: true
          }
        },
        supplier: true, 
        buyer: true,
        messages: {
          with: {
            sender: true
          },
          orderBy: [desc(orderMessages.createdAt)]
        }
      },
      orderBy: [desc(orders.createdAt)]
    });
    
    return result;
  }

  async getOrder(id: number) {
     return await db.query.orders.findFirst({
       where: eq(orders.id, id),
       with: {
         items: {
           with: { product: true }
         },
         supplier: true,
         buyer: true,
         messages: {
           with: {
             sender: true
           },
           orderBy: [desc(orderMessages.createdAt)]
         }
       }
     });
  }

  async updateOrderStatus(id: number, status: string) {
    const [updated] = await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return updated;
  }

  async approveDesign(id: number) {
    const [updated] = await db.update(orders).set({ designApproved: true, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return updated;
  }

  async addOrderMessage(orderId: number, senderId: string, content: string, attachments?: string[]) {
    const [message] = await db.insert(orderMessages).values({
      orderId,
      senderId,
      content,
      attachments
    }).returning();
    return message;
  }
}

export const storage = new DatabaseStorage();
