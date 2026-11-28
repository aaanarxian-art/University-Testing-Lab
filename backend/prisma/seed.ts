// All identities are fictional. Every seeded account shares one demo password (see README).
import { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";
const db = new PrismaClient();
let s = 42; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const FIRST = ["Wei","Mei","Jun","Lin","Hao","Ying","Tao","Xin","Ravi","Anya","Marco","Lena","Omar","Sofia","Daniel","Aiko","Kofi","Elena","Noah","Priya"];
const LAST = ["Chen","Wang","Li","Zhang","Liu","Patel","Garcia","Novak","Okafor","Tanaka","Silva","Haddad","Kim","Nguyen","Moreau","Ivanov"];
const PROGRAMS: Record<string,string> = { CS:"BSc Computer Science", ENG:"BEng Engineering", BUS:"BBA Business", NUR:"BSN Nursing", HUM:"BA Humanities", SCI:"BSc Natural Sciences" };
const letter = (n: number) => n>=90?"A":n>=80?"B":n>=70?"C":n>=60?"D":"F";
async function main() {
  if (await db.user.count()) { console.log("Already seeded; run 'docker compose down -v' to reset."); return; }
  const hash = await argon2.hash("Xian!Lab2026");
  const depts = [["CS","Computer Science","Algorithms, systems, and applied computing."],["ENG","Engineering","Civil, electrical, and mechanical engineering."],["BUS","Business Administration","Management, accounting, and entrepreneurship."],["NUR","Nursing and Health Sciences","Clinical practice and public health."],["HUM","Humanities","Literature, history, and philosophy."],["SCI","Natural Sciences","Biology, chemistry, and physics."]];
  const D = []; for (const [code,name,description] of depts) D.push(await db.department.create({ data: { code, name, description } }));
  const sem = await db.semester.create({ data: { name: "Fall 2026", startsOn: new Date("2026-09-01"), endsOn: new Date("2026-12-20") } });
  for (const [email, role] of [["admin",Role.SUPER_ADMIN],["uadmin",Role.UNIVERSITY_ADMIN],["registrar",Role.REGISTRAR],["itsupport",Role.IT_SUPPORT]] as const)
    await db.user.create({ data: { email: `${email}@xian.local`, passwordHash: hash, role } });
  const profs = [];
  for (let i = 1; i <= 12; i++) {
    const d = D[i % D.length];
    const u = await db.user.create({ data: { email: `prof${i}@xian.local`, passwordHash: hash, role: Role.PROFESSOR } });
    profs.push(await db.professor.create({ data: { userId: u.id, firstName: pick(FIRST), lastName: pick(LAST), title: pick(["Professor","Associate Professor","Lecturer"]), departmentId: d.id } }));
  }
  const courses = [];
  for (const d of D) for (let n = 1; n <= 4; n++) {
    const p = profs.filter(x => x.departmentId === d.id)[n % 2] ?? profs[0];
    courses.push(await db.course.create({ data: { code: `${d.code}${n}0${n}`, title: `${d.name} ${["Foundations","Methods","Applications","Seminar"][n-1]}`, credits: 3, departmentId: d.id, professorId: p.id, semesterId: sem.id } }));
  }
  for (let i = 1; i <= 300; i++) {
    const d = pick(D); const no = String(i).padStart(4, "0");
    const u = await db.user.create({ data: { email: `student${no}@xian.local`, passwordHash: hash, role: Role.STUDENT } });
    const st = await db.student.create({ data: { studentNo: `XU2026${no}`, userId: u.id, firstName: pick(FIRST), lastName: pick(LAST),
      dateOfBirth: new Date(1999 + Math.floor(rnd()*6), Math.floor(rnd()*12), 1 + Math.floor(rnd()*28)), departmentId: d.id, program: PROGRAMS[d.code],
      yearLevel: 1 + Math.floor(rnd()*4), status: rnd() < 0.95 ? "Active" : "On leave", phone: `555-01${String(i % 100).padStart(2,"0")}`,
      address: `${100 + i} Fictional Lane, Xian City`, admittedAt: new Date(2022 + Math.floor(rnd()*4), 8, 1), standing: pick(["Good","Good","Good","Honors","Probation"]) } });
    const mine = courses.filter(c => c.departmentId === d.id).slice(0, 3);
    for (const c of mine) {
      const e = await db.enrollment.create({ data: { studentId: st.id, courseId: c.id } });
      const score = 55 + Math.floor(rnd() * 45);
      await db.grade.create({ data: { enrollmentId: e.id, score, letter: letter(score) } });
    }
  }
  await db.announcement.createMany({ data: [
    { title: "Spring enrollment opens 6 January", body: "Students may register for spring courses through the portal from 6 January." },
    { title: "Engineering open lab week", body: "Tour the Engineering workshops and meet faculty.", departmentId: D[1].id },
    { title: "Library extended hours during finals", body: "The main library stays open until midnight during finals week." } ] });
  console.log("Seeded: 300 students, 12 professors, 24 courses.");
}
main().finally(() => db.$disconnect());
