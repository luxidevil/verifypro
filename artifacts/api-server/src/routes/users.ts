import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../lib/auth";

const router = Router();

router.get("/users/me/balance", authMiddleware, async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    res.json({
      credits: user.credits,
      usdEquivalent: user.credits / 100,
    });
  } catch (err) {
    req.log.error({ err }, "getMyBalance error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
