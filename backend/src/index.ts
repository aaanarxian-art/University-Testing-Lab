// SECURE application. Vulnerable lab code will live in a separate, isolated service (Phase 6).
import express from "express";
import helmet from "helmet";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { db } from "./db";
import { authRouter, csrfGuard } from "./auth";
import { publicRouter, apiRouter } from "./routes";

const secret = process.env.SESSION_SECRET;
if (!secret || secret.startsWith("change_me")) console.warn("WARNING: set a strong SESSION_SECRET in .env");
const PgStore = connectPg(session);
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(session({ store: new PgStore({ conString: process.env.DATABASE_URL, createTableIfMissing: true }), name: "connect.sid",
  secret: secret ?? "dev-only", resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false /* local HTTP; set true behind TLS */, maxAge: 2 * 3600_000 } }));
app.get("/api/health", async (_q, r) => { try { await db.$queryRaw`SELECT 1`; r.json({ status: "ok", database: "up" }); } catch { r.status(503).json({ status: "degraded", database: "down" }); } });
app.use("/api/public", publicRouter);
app.use("/api/auth", csrfGuard, authRouter);
app.use("/api", csrfGuard, apiRouter);
app.use((_e: unknown, _q: express.Request, r: express.Response, _n: express.NextFunction) => r.status(500).json({ error: "Internal error" }));
app.listen(4000, () => console.log("Xian API listening on :4000"));
