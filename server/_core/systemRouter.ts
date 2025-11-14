import { Router } from "express";
import { notifyOwner } from "./notification";


// Express Router 版本
export const systemRouter = Router();

// 健康檢查
systemRouter.get("/health", (req, res) => {
  res.json({ ok: true });
});

// 通知站長
systemRouter.post("/notifyOwner", async (req, res) => {
  const { title, content } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ error: "title and content are required" });
  }
  try {
    const delivered = await notifyOwner({ title, content });
    res.json({ success: delivered });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});
