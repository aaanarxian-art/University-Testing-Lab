import { Router } from "express";
import { Role } from "@prisma/client";
import { db } from "./db";
import { requireAuth, requireRole } from "./auth";

export const publicRouter = Router();
publicRouter.get("/departments", async (_q, r) => r.json(await db.department.findMany({ orderBy: { name: "asc" }, select: { id: true, code: true, name: true, description: true } })));
publicRouter.get("/announcements", async (_q, r) => r.json(await db.announcement.findMany({ orderBy: { publishedAt: "desc" }, take: 10, select: { id: true, title: true, body: true, publishedAt: true } })));

const STAFF: Role[] = [Role.SUPER_ADMIN, Role.UNIVERSITY_ADMIN, Role.REGISTRAR];
export const apiRouter = Router();
apiRouter.use(requireAuth);

apiRouter.get("/courses", async (_q, r) => r.json(await db.course.findMany({ include: { department: { select: { code: true } }, professor: { select: { firstName: true, lastName: true } } } })));

apiRouter.get("/students", requireRole(...STAFF), async (q, r) => {
  const page = Math.max(1, Number(q.query.page) || 1), size = 25;
  const [total, rows] = await Promise.all([db.student.count(), db.student.findMany({ skip: (page - 1) * size, take: size, orderBy: { studentNo: "asc" }, include: { department: { select: { code: true } } } })]);
  r.json({ page, total, rows });
});
apiRouter.get("/students/:id", async (q, r) => {
  const id = Number(q.params.id);
  if (!Number.isInteger(id)) return r.status(400).json({ error: "Invalid id" });
  const st = await db.student.findUnique({ where: { id }, include: { department: true, enrollments: { include: { course: true, grade: true } } } });
  if (!st) return r.status(404).json({ error: "Not found" });
  // Object-level authorization: students may only read their own record.
  if (q.session.role === Role.STUDENT && st.userId !== q.session.userId) return r.status(404).json({ error: "Not found" });
  if (q.session.role !== Role.STUDENT && !STAFF.includes(q.session.role!)) return r.status(403).json({ error: "Forbidden" });
  r.json(st);
});
apiRouter.get("/me/enrollments", requireRole(Role.STUDENT), async (q, r) => {
  const st = await db.student.findUnique({ where: { userId: q.session.userId! } });
  r.json(st ? await db.enrollment.findMany({ where: { studentId: st.id }, include: { course: true, grade: true } }) : []);
});
