import { db } from "./db";
import {
  profiles, products, categories, orders, orderItems, orderMessages, withdrawals,
  type InsertProfile, type Profile,
  type InsertProduct, type Product,
  type InsertOrderItem, type Order,
  type CreateOrderRequest,
  users 
} from "@shared/schema";
import { eq, and, desc, inArray } from "drizzle-orm";

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(id: number, updates: Partial<InsertProfile>): Promise<Profile>;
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
  approveDesign(id: number): Promise<Order>;
  getSupplierStats(supplierId: string): Promise<any>;
  
  // Withdrawals
  getWithdrawals(userId: string): Promise<any[]>;
  createWithdrawal(userId: string, amount: number): Promise<any>;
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

  async updateProfile(id: number, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles).set(updates).where(eq(profiles.id, id)).returning();
    return updated;
  }

  async updateProfileStatus(id: number, status: "pending" | "approved" | "rejected"): Promise<Profile> {
    const [updated] = await db.update(profiles).set({ status }).where(eq(profiles.id, id)).returning();
    return updated;
  }

  async getAllProfiles(): Promise<(Profile & { user: any })[]> {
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
    if (filters?.supplierId && filters.supplierId !== "undefined" && filters.supplierId !== "") {
      conditions.push(eq(products.supplierId, filters.supplierId));
    }
    
    if (conditions.length > 0) {
      // @ts-ignore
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
  async createOrder(buyerId: string, items: { productId: number; quantity: number; metadata?: any }[]): Promise<Order[]> {
    const productIds = items.map(i => i.productId);
    const productList = await db.select().from(products).where(inArray(products.id, productIds));
    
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

    for (const [supplierId, supplierItems] of itemsBySupplier.entries()) {
      let totalAmount = 0;
      const orderItemsData: any[] = [];
      
      // Auto-add design service if ceramics present
      const hasCeramics = supplierItems.some(item => {
        const p = productList.find(prod => prod.id === item.productId);
        return p?.sku?.startsWith('KG-') || p?.sku?.startsWith('GL-');
      });

      if (hasCeramics) {
        const designService = await db.query.products.findFirst({ where: eq(products.sku, 'SRV-MAKET') });
        if (designService && !supplierItems.find(i => i.productId === designService.id)) {
          supplierItems.push({ productId: designService.id, quantity: 1 });
          // Refresh productList if needed or just handle it
          const dsPrice = Number(designService.price);
          totalAmount += dsPrice;
          orderItemsData.push({
            productId: designService.id,
            quantity: 1,
            priceAtTime: designService.price,
            metadata: { autoAdded: true }
          });
        }
      }

      for (const item of supplierItems) {
        // Skip if already handled by auto-add
        if (orderItemsData.find(oid => oid.productId === item.productId)) continue;

        const product = productList.find(p => p.id === item.productId)!;
        const price = Number(product.price);
        totalAmount += price * item.quantity;
        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          priceAtTime: product.price,
          metadata: item.metadata
        });
      }

      const [newOrder] = await db.insert(orders).values({
        buyerId,
        supplierId,
        totalAmount: totalAmount.toFixed(2),
        status: "new"
      }).returning();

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

  async seedProducts() {
    const categoriesList = await this.getCategories();
    let ceramicCat = categoriesList.find(c => c.slug === "photo-ceramics");
    if (!ceramicCat) {
      ceramicCat = await this.createCategory({ name: "Фотокерамика", slug: "photo-ceramics", description: "Керамогранит и стекло" });
    }

    const admin = await db.query.users.findFirst();
    if (!admin) return;

    // Create test designer orders
    const testBuyer = await db.query.users.findFirst({ where: eq(users.email, "buyer@test.ru") });
    if (testBuyer) {
      const existingOrders = await db.select().from(orders).where(eq(orders.buyerId, testBuyer.id));
      if (existingOrders.length < 5) {
        // Seed some diverse orders for the designer
        const products_list = await db.select().from(products).limit(5);
        if (products_list.length > 0) {
          const statuses = ["confirmed", "processing", "design_ready", "pending_approval", "design_approved", "completed"];
          for (const status of statuses) {
             const [newOrder] = await db.insert(orders).values({
               buyerId: testBuyer.id,
               supplierId: admin.id,
               status: status as any,
               totalAmount: (Math.random() * 5000 + 1000).toFixed(2),
             }).returning();

             await db.insert(orderItems).values({
               orderId: newOrder.id,
               productId: products_list[0].id,
               quantity: 1,
               priceAtTime: products_list[0].price,
               metadata: {
                 notes: "Тестовое ТЗ: Сделать ретушь, убрать блики, заменить фон на художественный.",
                 photos: ["https://images.unsplash.com/photo-1544005313-94ddf0286df2"]
               }
             });
          }
        }
      }
    }

    const keramoData = [
      { name: "Керамогранит 13х18 (XS)", price: "1000", sku: "KG-1318" },
      { name: "Керамогранит 18х24 (XS)", price: "1800", sku: "KG-1824" },
      { name: "Керамогранит 20х30 (XS)", price: "2500", sku: "KG-2030" },
      { name: "Керамогранит 24х30 (XS)", price: "3000", sku: "KG-2430" },
      { name: "Керамогранит 30х40 (XS)", price: "4700", sku: "KG-3040" },
      { name: "Керамогранит 40х60 (XS)", price: "12000", sku: "KG-4060" },
      { name: "Керамогранит 50х70 (S)", price: "16000", sku: "KG-5070" },
      { name: "Керамогранит 55х80 (S)", price: "27500", sku: "KG-5580" },
      { name: "Керамогранит 60х100 (S)", price: "35000", sku: "KG-60100" },
      { name: "Керамогранит 60х120 (S)", price: "40000", sku: "KG-60120" },
      { name: "Керамогранит 100х70 (M)", price: "50000", sku: "KG-10070" },
      { name: "Керамогранит 120х50 (M)", price: "35000", sku: "KG-12050" },
      { name: "Керамогранит 120х70 (M)", price: "50000", sku: "KG-12070" },
      { name: "Керамогранит 120х80 (M)", price: "70000", sku: "KG-12080" },
      { name: "Керамогранит 130х60 (M)", price: "44000", sku: "KG-13060" },
      { name: "Керамогранит 130х70 (M)", price: "70000", sku: "KG-13070" },
      { name: "Керамогранит 140х60 (L)", price: "47000", sku: "KG-14060" },
      { name: "Керамогранит 140х70 (L)", price: "75000", sku: "KG-14070" },
      { name: "Керамогранит 150х60 (L)", price: "52000", sku: "KG-15060" },
      { name: "Керамогранит 150х70 (L)", price: "80000", sku: "KG-15070" },
      { name: "Керамогранит 160х60 (XL)", price: "60000", sku: "KG-16060" },
      { name: "Керамогранит 160х70 (XL)", price: "80000", sku: "KG-16070" },
      { name: "Керамогранит 170х60 (XL)", price: "80000", sku: "KG-17060" },
      { name: "Керамогранит 170х70 (XL)", price: "85000", sku: "KG-17070" },
      { name: "Керамогранит 180х60 (XL)", price: "80000", sku: "KG-18060" },
      { name: "Керамогранит 180х80 (XL)", price: "100000", sku: "KG-18080" },
      { name: "Керамогранит 180х90 (XXL)", price: "115000", sku: "KG-18090" },
      { name: "Керамогранит 190х90 (XXL)", price: "120000", sku: "KG-19090" },
      { name: "Керамогранит 200х80 (XXL)", price: "115000", sku: "KG-20080" },
      { name: "Керамогранит 200х90 (XXL)", price: "120000", sku: "KG-20090" },
    ];

    const glassData = [
      { name: "Стекло 9x12 (6мм)", price: "2500", sku: "GL-912" },
      { name: "Стекло 13x18 (6мм)", price: "3500", sku: "GL-1318" },
      { name: "Стекло 18x24 (8мм)", price: "4900", sku: "GL-1824" },
      { name: "Стекло 24x30 (10мм)", price: "7000", sku: "GL-2430" },
      { name: "Стекло 30x40 (10мм)", price: "11000", sku: "GL-3040" },
      { name: "Стекло 40x60 (10мм, Фото 30х40)", price: "27000", sku: "GL-4060-P" },
      { name: "Стекло 40x60 (10мм, Полная запечатка)", price: "38000", sku: "GL-4060-F" },
      { name: "Стекло 50x70 (10мм)", price: "54000", sku: "GL-5070" },
      { name: "Стекло 55x80 (10мм)", price: "75000", sku: "GL-5580" },
      { name: "Стекло 60x100 (10мм)", price: "97000", sku: "GL-60100" },
      { name: "Стекло 60x120 (10мм)", price: "107000", sku: "GL-60120" },
      { name: "Стекло d 20 (6мм)", price: "5000", sku: "GL-D20" },
      { name: "Стекло d 24 (6мм)", price: "6200", sku: "GL-D24" },
      { name: "Стекло d 30 (8мм)", price: "9000", sku: "GL-D30" },
    ];

    const serviceData = [
      { name: "Макет", price: "350", sku: "SRV-MAKET", description: "Подготовка изображения дизайнером" },
      { name: "Встреча", price: "1200", sku: "SRV-MEET", description: "Стоимость за час" },
      { name: "Реставрация", price: "1500", sku: "SRV-RESTORE", description: "Профессиональная реставрация фото" },
    ];

    for (const item of [...keramoData, ...glassData, ...serviceData]) {
      const existing = await db.query.products.findFirst({ where: eq(products.sku, item.sku) });
      if (!existing) {
        await this.createProduct({
          ...item,
          supplierId: admin.id,
          categoryId: ceramicCat.id,
          isActive: true
        } as any);
      }
    }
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

  async getSupplierStats(supplierId: string) {
    const supplierOrders = await db.query.orders.findMany({
      where: eq(orders.supplierId, supplierId),
      with: {
        messages: true
      }
    });

    const totalRevenue = supplierOrders
      .filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const ordersCount = supplierOrders.length;
    const pendingOrdersCount = supplierOrders.filter(o => 
      ['new', 'confirmed', 'processing', 'design_ready', 'pending_approval'].includes(o.status)
    ).length;

    // Last 30 days stats
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const dailyStatsMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(new Date().getDate() - i);
      dailyStatsMap.set(d.toISOString().split('T')[0], 0);
    }

    supplierOrders.forEach(o => {
      if (o.createdAt && o.createdAt >= thirtyDaysAgo) {
        const dateStr = o.createdAt.toISOString().split('T')[0];
        if (dailyStatsMap.has(dateStr)) {
          dailyStatsMap.set(dateStr, (dailyStatsMap.get(dateStr) || 0) + 1);
        }
      }
    });

    const dailyStats = Array.from(dailyStatsMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Recent activity (mocking combined status changes and messages for now)
    const recentActivity = supplierOrders
      .flatMap(o => [
        ...(o.messages || []).map(m => ({
          id: m.id,
          type: 'message' as const,
          content: m.content.substring(0, 50),
          orderId: o.id,
          createdAt: m.createdAt?.toISOString() || new Date().toISOString()
        })),
        {
          id: o.id * 1000, // Dummy ID
          type: 'status_change' as const,
          content: `Статус заказа изменился на: ${o.status}`,
          orderId: o.id,
          createdAt: o.updatedAt?.toISOString() || o.createdAt?.toISOString() || new Date().toISOString()
        }
      ])
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    return {
      totalRevenue,
      ordersCount,
      pendingOrdersCount,
      dailyStats,
      recentActivity
    };
  }

  async getWithdrawals(userId: string) {
    return await db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt));
  }

  async createWithdrawal(userId: string, amount: number) {
    const [newWithdrawal] = await db.insert(withdrawals).values({
      userId,
      amount: amount.toFixed(2),
      status: "pending"
    }).returning();
    return newWithdrawal;
  }
}

export const storage = new DatabaseStorage();
