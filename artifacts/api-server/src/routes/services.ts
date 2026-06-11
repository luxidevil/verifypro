import { Router } from "express";
import { db, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../lib/auth";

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

export default router;
