import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Object Storage Setup
  registerObjectStorageRoutes(app);

  // === Profiles ===
  app.get(api.profiles.current.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    let profile = await storage.getProfile(userId);
    if (!profile) return res.json(null); 
    
    // Auto-approve existing pending profiles for demo
    if (profile.status === "pending") {
      profile = await storage.updateProfileStatus(profile.id, "approved");
    }
    
    res.json(profile);
  });

  app.patch(api.profiles.current.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertProfileSchema.partial().parse(req.body);
      const profile = await storage.getProfile(userId);
      if (!profile) return res.status(404).json({ message: "Profile not found" });
      
      const updated = await storage.updateProfile(profile.id, input);
      res.json(updated);
    } catch (err) {
      handleError(err, res);
    }
  });

  app.post(api.profiles.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.profiles.create.input.parse(req.body);
      // Ensure one profile per user
      const existing = await storage.getProfile(req.user.claims.sub);
      if (existing) return res.status(400).json({ message: "Profile already exists" });

      const profile = await storage.createProfile({
        ...input,
        userId: req.user.claims.sub,
        status: "approved", // Auto-approve for demo mode
      } as any);
      res.status(201).json(profile);
    } catch (err) {
      handleError(err, res);
    }
  });

  // Admin Routes (Profile Management)
  app.get(api.profiles.list.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin access required" });
    
    const profiles = await storage.getAllProfiles();
    res.json(profiles);
  });

  app.patch(api.profiles.updateStatus.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin access required" });
    
    const targetId = Number(req.params.id);
    const { status } = req.body;
    const updated = await storage.updateProfileStatus(targetId, status);
    res.json(updated);
  });

  // === Categories ===
  app.get(api.categories.list.path, async (req, res) => {
    const categories = await storage.getCategories();
    res.json(categories);
  });

  // === Products ===
  app.get(api.products.list.path, async (req, res) => {
    const filters = {
      categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
      supplierId: (req.query.supplierId === "undefined" || req.query.supplierId === "") ? undefined : (req.query.supplierId as string | undefined),
      search: req.query.search as string | undefined,
    };
    const products = await storage.getProducts(filters);
    res.json(products);
  });

  app.post(api.products.create.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    // Allow admin to create products too (as a supplier for their own items)
    if (!profile || (profile.role !== "supplier" && profile.role !== "admin")) {
      return res.status(403).json({ message: "Only suppliers and admins can create products" });
    }
    if (profile.status !== "approved") return res.status(403).json({ message: "Account not approved" });

    try {
      const input = api.products.create.input.parse(req.body);
      const product = await storage.createProduct({
        ...input,
        supplierId: req.user.claims.sub,
      } as any);
      res.status(201).json(product);
    } catch (err) {
      handleError(err, res);
    }
  });

  app.get(api.products.get.path, async (req, res) => {
    const product = await storage.getProduct(Number(req.params.id));
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  });
  
  app.put(api.products.update.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    const productId = Number(req.params.id);
    const existing = await storage.getProduct(productId);
    
    if (!existing) return res.status(404).json({ message: "Product not found" });
    if (!profile || (existing.supplierId !== req.user.claims.sub && profile.role !== "admin")) {
      return res.status(403).json({ message: "Forbidden" });
    }

    try {
      const input = api.products.update.input.parse(req.body);
      const updated = await storage.updateProduct(productId, input);
      res.json(updated);
    } catch (err) {
      handleError(err, res);
    }
  });

  app.delete(api.products.delete.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    const productId = Number(req.params.id);
    const existing = await storage.getProduct(productId);
    
    if (!existing) return res.status(404).json({ message: "Product not found" });
    if (!profile || (existing.supplierId !== req.user.claims.sub && profile.role !== "admin")) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await storage.deleteProduct(productId);
    res.status(204).send();
  });

  // === Orders ===
  app.get(api.orders.list.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    if (!profile) return res.status(401).json({ message: "Unauthorized" });

    let filters: any = {};
    if (profile.role === "buyer") filters.buyerId = req.user.claims.sub;
    if (profile.role === "supplier") filters.supplierId = req.user.claims.sub;
    // Admin sees all

    const orders = await storage.getOrders(filters);
    res.json(orders);
  });

  app.post(api.orders.create.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    if (!profile || profile.role !== "buyer") {
      return res.status(403).json({ message: "Only buyers can place orders" });
    }
    if (profile.status !== "approved") return res.status(403).json({ message: "Account not approved" });

    try {
      const input = api.orders.create.input.parse(req.body);
      const orders = await storage.createOrder(req.user.claims.sub, input.items);
      res.status(201).json(orders[0]); // Return first order or generic success
    } catch (err) {
      handleError(err, res);
    }
  });

  app.patch(api.orders.updateStatus.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    const orderId = Number(req.params.id);
    const { status } = req.body;
    
    const order = await storage.getOrder(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (!profile) return res.status(403).json({ message: "Forbidden" });

    let allowed = false;
    if (profile.role === "admin") allowed = true;
    else if (profile.role === "supplier" && order.supplierId === req.user.claims.sub) allowed = true;
    else if (profile.role === "designer") allowed = true;
    else if (profile.role === "buyer" && order.buyerId === req.user.claims.sub && status === "cancelled" && order.status === "new") allowed = true;

    if (!allowed) return res.status(403).json({ message: "Forbidden state change" });

    const updated = await storage.updateOrderStatus(orderId, status);
    res.json(updated);
  });

  app.post(api.orders.approveDesign.path, isAuthenticated, async (req: any, res) => {
    const orderId = Number(req.params.id);
    const order = await storage.getOrder(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    if (order.buyerId !== req.user.claims.sub) return res.status(403).json({ message: "Only buyer can approve design" });

    const updated = await storage.approveDesign(orderId);
    res.json(updated);
  });

  app.post(api.orders.addMessage.path, isAuthenticated, async (req: any, res) => {
    const orderId = Number(req.params.id);
    const order = await storage.getOrder(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const userId = req.user.claims.sub;
    if (order.buyerId !== userId && order.supplierId !== userId) {
      const profile = await storage.getProfile(userId);
      if (profile?.role !== "admin") return res.status(403).json({ message: "Access denied" });
    }

    try {
      const input = api.orders.addMessage.input.parse(req.body);
      const message = await storage.addOrderMessage(orderId, userId, input.content, input.attachments);
      res.status(201).json(message);
    } catch (err) {
      handleError(err, res);
    }
  });

  // === Supplier Stats ===
  app.get(api.orders.getStats.path, isAuthenticated, async (req: any, res) => {
    const profile = await storage.getProfile(req.user.claims.sub);
    if (!profile || (profile.role !== "supplier" && profile.role !== "admin")) {
      return res.status(403).json({ message: "Access denied" });
    }

    try {
      const stats = await storage.getSupplierStats(req.user.claims.sub);
      res.json(stats);
    } catch (err) {
      handleError(err, res);
    }
  });

  // === Withdrawals ===
  app.get(api.withdrawals.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const history = await storage.getWithdrawals(userId);
    res.json(history);
  });

  app.post(api.withdrawals.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const { amount } = api.withdrawals.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      
      const withdrawal = await storage.createWithdrawal(userId, amount);
      res.status(201).json(withdrawal);
    } catch (err) {
      handleError(err, res);
    }
  });

  // Seed Data
  seedDatabase().then(() => {
    storage.seedProducts().catch(console.error);
  });

  return httpServer;
}

function handleError(err: any, res: any) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      message: err.errors[0].message,
      field: err.errors[0].path.join('.'),
    });
  }
  console.error(err);
  res.status(500).json({ message: "Internal Server Error" });
}

async function seedDatabase() {
  const categoriesList = await storage.getCategories();
  if (categoriesList.length === 0) {
    console.log("Seeding categories...");
    await storage.createCategory({ name: "Гробы и урны", slug: "caskets-urns", description: "Высококачественные деревянные и металлические гробы" });
    await storage.createCategory({ name: "Церемониальные услуги", slug: "services", description: "Транспортировка, музыка и распорядители" });
    await storage.createCategory({ name: "Цветы и декор", slug: "flowers", description: "Венки, букеты и оформление зала" });
    await storage.createCategory({ name: "Памятники", slug: "monuments", description: "Надгробия из гранита и мрамора" });
    await storage.createCategory({ name: "Фотокерамика", slug: "photo-ceramics", description: "Керамогранит и стекло" });
  }
}
