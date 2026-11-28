// SECURE implementation: sessions, argon2, CSRF, RBAC, rate limiting.
import { Router, Request, Response, NextFunction } from "express";
import argon2 from "argon2";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Role } from "@prisma/client";
import { db } from "./db";

declare module "express-session" { interface SessionData { userId?: number; role?: Role; csrf?: string } }

export function csrfGuard(req: Request, res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const t = req.get("x-csrf-token");
  if (!t || !req.session.csrf || t.length !== req.session.csrf.length ||
      !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(req.session.csrf))) return res.status(403).json({ error: "Invalid CSRF token" });
  next();
}
export const requireAuth = (req: Request, res: Response, next: NextFunction) =>
  req.session.userId ? next() : res.status(401).json({ error: "Authentication required" });
export const requireRole = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) =>
  req.session.role && roles.includes(req.session.role) ? next() : res.status(403).json({ error: "Forbidden" });

const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: "Too many attempts. Try again later." } });
const loginBody = z.object({ email: z.string().email().max(120), password: z.string().min(1).max(200) });
export const authRouter = Router();

authRouter.get("/csrf", (req, res) => { req.session.csrf ??= crypto.randomBytes(32).toString("hex"); res.json({ csrfToken: req.session.csrf }); });

authRouter.post("/login", loginLimiter, async (req, res) => {
  const parsed = loginBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  const ok = !!user && user.active && await argon2.verify(user.passwordHash, password);
  await db.loginHistory.create({ data: { userId: user?.id, email, success: ok, ip: req.ip ?? "unknown", userAgent: (req.get("user-agent") ?? "").slice(0, 200) } });
  if (!ok || !user) return res.status(401).json({ error: "Invalid email or password" });
  const csrf = req.session.csrf;
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Internal error" });
    req.session.userId = user.id; req.session.role = user.role; req.session.csrf = csrf ?? crypto.randomBytes(32).toString("hex");
    res.json({ id: user.id, email: user.email, role: user.role, csrfToken: req.session.csrf });
  });
});
authRouter.post("/logout", requireAuth, (req, res) => req.session.destroy(() => { res.clearCookie("connect.sid"); res.json({ ok: true }); }));
authRouter.get("/me", requireAuth, async (req, res) => {
  const u = await db.user.findUnique({ where: { id: req.session.userId }, select: { id: true, email: true, role: true } });
  res.json(u);
});
