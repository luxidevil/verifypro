import { Router } from "express";
import bcrypt from "bcrypt";
import { db, usersTable, servicesTable, transactionsTable } from "@workspace/db";
import { eq, sql, desc, count } from "drizzle-orm";
import { adminMiddleware } from "../lib/auth";

const router = Router();

router.get("/admin/users", adminMiddleware, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(usersTable.id);
    const txCounts = await db
      .select({
        userId: transactionsTable.userId,
        count: count(),
      })
      .from(transactionsTable)
      .groupBy(transactionsTable.userId);
    const countMap = new Map(txCounts.map((r) => [r.userId, Number(r.count)]));
    res.json(
      users.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        credits: u.credits,
        isAdmin: u.isAdmin,
        createdAt: u.createdAt,
        transactionCount: countMap.get(u.id) ?? 0,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "adminListUsers error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/users", adminMiddleware, async (req, res) => {
  try {
    const { email, password, name, credits = 0, isAdmin = false } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: "email, password, and name are required" });
      return;
    }
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(usersTable)
      .values({ email, passwordHash, name, credits, isAdmin })
      .returning();
    res.status(201).json({
      id: user.id,
      email: user.email,
      name: user.name,
      credits: user.credits,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt,
      transactionCount: 0,
    });
  } catch (err) {
    req.log.error({ err }, "adminCreateUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/users/:id/credits", adminMiddleware, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid user id" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const { credits, delta } = req.body;
    let newCredits: number;
    if (typeof credits === "number") {
      newCredits = Math.max(0, credits);
    } else if (typeof delta === "number") {
      newCredits = Math.max(0, user.credits + delta);
    } else {
      res.status(400).json({ error: "Provide either 'credits' (absolute) or 'delta' (relative) field" });
      return;
    }
    const [updated] = await db
      .update(usersTable)
      .set({ credits: newCredits })
      .where(eq(usersTable.id, id))
      .returning();
    const [txRow] = await db
      .select({ count: count() })
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, id));
    res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      credits: updated.credits,
      isAdmin: updated.isAdmin,
      createdAt: updated.createdAt,
      transactionCount: Number(txRow?.count ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "adminAdjustCredits error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/services", adminMiddleware, async (req, res) => {
  try {
    const services = await db.select().from(servicesTable).orderBy(servicesTable.id);
    res.json(
      services.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        creditCost: s.creditCost,
        isActive: s.isActive,
        createdAt: s.createdAt,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "adminListServices error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/services", adminMiddleware, async (req, res) => {
  try {
    const { name, description, creditCost, isActive = true } = req.body;
    if (!name || !description || creditCost == null) {
      res.status(400).json({ error: "name, description, and creditCost are required" });
      return;
    }
    const [service] = await db
      .insert(servicesTable)
      .values({ name, description, creditCost, isActive })
      .returning();
    res.status(201).json({
      id: service.id,
      name: service.name,
      description: service.description,
      creditCost: service.creditCost,
      isActive: service.isActive,
      createdAt: service.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "adminCreateService error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/services/:id", adminMiddleware, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid service id" });
      return;
    }
    const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Service not found" });
      return;
    }
    const { name, description, creditCost, isActive } = req.body;
    const updates: Partial<typeof servicesTable.$inferInsert> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (creditCost !== undefined) updates.creditCost = creditCost;
    if (isActive !== undefined) updates.isActive = isActive;
    const [updated] = await db
      .update(servicesTable)
      .set(updates)
      .where(eq(servicesTable.id, id))
      .returning();
    res.json({
      id: updated.id,
      name: updated.name,
      description: updated.description,
      creditCost: updated.creditCost,
      isActive: updated.isActive,
      createdAt: updated.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "adminUpdateService error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/services/:id", adminMiddleware, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid service id" });
      return;
    }
    const [existing] = await db.select().from(servicesTable).where(eq(servicesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Service not found" });
      return;
    }
    await db.delete(servicesTable).where(eq(servicesTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "adminDeleteService error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/stats", adminMiddleware, async (req, res) => {
  try {
    const [userCount] = await db.select({ count: count() }).from(usersTable);
    const [txData] = await db
      .select({
        totalTransactions: count(),
        totalCreditsIssued: sql<number>`COALESCE(SUM(credits_added), 0)`,
        totalUsdtReceived: sql<number>`COALESCE(SUM(amount_usdt::numeric), 0)`,
      })
      .from(transactionsTable)
      .where(eq(transactionsTable.status, "confirmed"));
    const [activeServiceCount] = await db
      .select({ count: count() })
      .from(servicesTable)
      .where(eq(servicesTable.isActive, true));
    const recentTransactions = await db
      .select()
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.createdAt))
      .limit(10);
    res.json({
      totalUsers: Number(userCount?.count ?? 0),
      totalCreditsIssued: Number(txData?.totalCreditsIssued ?? 0),
      totalUsdtReceived: Number(txData?.totalUsdtReceived ?? 0),
      totalTransactions: Number(txData?.totalTransactions ?? 0),
      activeServices: Number(activeServiceCount?.count ?? 0),
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        txHash: t.txHash,
        amountUsdt: parseFloat(t.amountUsdt),
        creditsAdded: t.creditsAdded,
        status: t.status,
        verifiedAt: t.verifiedAt,
        createdAt: t.createdAt,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "adminGetStats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
