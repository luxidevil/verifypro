import { Router } from "express";
import { db, servicesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../lib/auth";
import { randomUUID } from "crypto";

const router = Router();

router.get("/services", async (req, res) => {
  try {
    const services = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.isActive, true))
      .orderBy(servicesTable.id);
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
    req.log.error({ err }, "listServices error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/services/:id/use", authMiddleware, async (req, res) => {
  try {
    const serviceId = parseInt(String(req.params.id), 10);
    if (isNaN(serviceId)) {
      res.status(400).json({ error: "Invalid service id" });
      return;
    }

    const [service] = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .limit(1);
    if (!service) {
      res.status(404).json({ error: "Service not found" });
      return;
    }
    if (!service.isActive) {
      res.status(400).json({ error: "Service is not active" });
      return;
    }

    const userId = req.user!.userId;
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    if (user.credits < service.creditCost) {
      res.status(400).json({ error: "Insufficient credits" });
      return;
    }

    const [updated] = await db
      .update(usersTable)
      .set({ credits: user.credits - service.creditCost })
      .where(eq(usersTable.id, userId))
      .returning();

    const referenceId = `VRF-${randomUUID().split("-")[0].toUpperCase()}`;

    res.json({
      referenceId,
      serviceName: service.name,
      creditsDeducted: service.creditCost,
      newBalance: updated.credits,
    });
  } catch (err) {
    req.log.error({ err }, "useService error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
