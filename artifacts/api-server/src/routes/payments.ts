import { Router } from "express";
import { db, usersTable, transactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { authMiddleware } from "../lib/auth";

const ADMIN_WALLET = "0xf6276d548ad04e317bc5c67d18d34ddba36d1907";
const USDT_BEP20_CONTRACT = "0x55d398326f99059ff775485246999027b3197955";
const BSCSCAN_API = "https://api.bscscan.com/api";
const CREDITS_PER_USD = 100;

interface BscTokenTransferEvent {
  topics: string[];
  data: string;
  address: string;
}

interface BscTransactionReceipt {
  status: string;
  logs?: BscTokenTransferEvent[];
}

async function getTransactionReceipt(txHash: string): Promise<BscTransactionReceipt | null> {
  try {
    const url = `${BSCSCAN_API}?module=proxy&action=eth_getTransactionReceipt&txhash=${txHash}&apikey=YourApiKeyToken`;
    const resp = await fetch(url);
    const data = await resp.json() as { result: BscTransactionReceipt | null };
    return data.result;
  } catch {
    return null;
  }
}

async function getTokenTransfers(txHash: string): Promise<number | null> {
  try {
    const url = `${BSCSCAN_API}?module=account&action=tokentx&contractaddress=${USDT_BEP20_CONTRACT}&address=${ADMIN_WALLET}&sort=desc&apikey=YourApiKeyToken`;
    const resp = await fetch(url);
    const data = await resp.json() as {
      status: string;
      result: Array<{
        hash: string;
        to: string;
        value: string;
        tokenDecimal: string;
        confirmations: string;
      }>;
    };
    if (data.status !== "1" || !Array.isArray(data.result)) return null;
    const tx = data.result.find(
      (t) => t.hash.toLowerCase() === txHash.toLowerCase() &&
             t.to.toLowerCase() === ADMIN_WALLET.toLowerCase()
    );
    if (!tx) return null;
    const decimals = parseInt(tx.tokenDecimal, 10) || 18;
    const amount = Number(tx.value) / Math.pow(10, decimals);
    return amount;
  } catch {
    return null;
  }
}

const router = Router();

router.post("/payments/verify", authMiddleware, async (req, res) => {
  try {
    const { txHash } = req.body;
    if (!txHash || typeof txHash !== "string" || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      res.status(400).json({ error: "Invalid transaction hash format" });
      return;
    }

    const existing = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.txHash, txHash.toLowerCase()))
      .limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Transaction has already been used" });
      return;
    }

    const receipt = await getTransactionReceipt(txHash);
    if (!receipt) {
      res.status(402).json({ error: "Transaction not found on-chain. Please wait for confirmation." });
      return;
    }
    if (receipt.status !== "0x1") {
      res.status(400).json({ error: "Transaction failed on-chain" });
      return;
    }

    const amountUsdt = await getTokenTransfers(txHash);
    if (amountUsdt === null || amountUsdt <= 0) {
      res.status(400).json({
        error: "Could not verify USDT transfer to admin wallet. Ensure you sent USDT BEP20 to the correct address.",
      });
      return;
    }

    const creditsAdded = Math.floor(amountUsdt * CREDITS_PER_USD);
    const userId = req.user!.userId;

    const [transaction] = await db
      .insert(transactionsTable)
      .values({
        userId,
        txHash: txHash.toLowerCase(),
        amountUsdt: amountUsdt.toString(),
        creditsAdded,
        status: "confirmed",
        verifiedAt: new Date(),
      })
      .returning();

    const [updated] = await db
      .update(usersTable)
      .set({ credits: (await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1))[0].credits + creditsAdded })
      .where(eq(usersTable.id, userId))
      .returning();

    res.json({
      creditsAdded,
      amountUsdt,
      newBalance: updated.credits,
      transaction: {
        id: transaction.id,
        txHash: transaction.txHash,
        amountUsdt: parseFloat(transaction.amountUsdt),
        creditsAdded: transaction.creditsAdded,
        status: transaction.status,
        verifiedAt: transaction.verifiedAt,
        createdAt: transaction.createdAt,
      },
    });
  } catch (err) {
    req.log.error({ err }, "verifyPayment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/payments/history", authMiddleware, async (req, res) => {
  try {
    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, req.user!.userId))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(50);
    res.json(
      transactions.map((t) => ({
        id: t.id,
        txHash: t.txHash,
        amountUsdt: parseFloat(t.amountUsdt),
        creditsAdded: t.creditsAdded,
        status: t.status,
        verifiedAt: t.verifiedAt,
        createdAt: t.createdAt,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "getPaymentHistory error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
