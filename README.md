# Xian University

> ⚠️ **WARNING:** This project becomes an *intentionally vulnerable* penetration-testing lab (Phase 6+). Run it only locally. Never expose it to the internet. All data is fictional.

## Status: Phase 2 (auth, schema, seed data)
No vulnerable code exists yet. The only service published to the host is nginx, bound to `127.0.0.1:80`.

## Run
```
cp .env.example .env     # then edit the passwords
docker compose up -d --build
curl http://localhost/api/health
```
Open http://localhost/ . Reset the database: `docker compose down -v && docker compose up -d --build`.

## Layout
`frontend/` React+TS+Tailwind · `backend/` Express+TS (secure app) · `database/init/` SQL schema+seed · `nginx/` reverse proxy · `docs/` · `tests/`

## Phase 2: auth, schema, seed
```
docker compose up -d --build
docker compose exec backend npm run seed     # 300 students, 12 professors, 24 courses
```
Demo accounts (fictional, local-only, shared password `Xian!Lab2026`): `admin@`, `uadmin@`, `registrar@`, `itsupport@`, `prof1@`…`prof12@`, `student0001@`…`student0300@` + `xian.local`.

Login flow: `GET /api/auth/csrf` → `POST /api/auth/login` with header `x-csrf-token` (keep the cookie jar).
