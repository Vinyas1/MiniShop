# MiniShop — Django + React + SQLite

Original MiniShop CRUD behavior retained. Database **remains SQLite**.

## Local backend (development)
```bash
cd backend
python -m venv .venv
# activate your venv
pip install -r requirements.txt
DJANGO_DEBUG=true python manage.py migrate
DJANGO_DEBUG=true python manage.py test
DJANGO_DEBUG=true python manage.py runserver
```

## Local frontend
```bash
cd frontend
npm install
npm run dev
```
Vite proxies `/api/` to Django at port 8000.

## Docker Compose / Azure VM
1. Copy `.env.example` to `.env`, generate a strong secret key, and set the VM IP/domain in `DJANGO_ALLOWED_HOSTS`.
2. Run `docker compose build`.
3. Run `docker compose run --rm backend python manage.py migrate`.
4. Run `docker compose up -d --wait`.
5. Check `curl -f http://127.0.0.1:8080/health/` on the VM.
6. Place an existing host Nginx HTTPS reverse proxy in front of localhost port 8080. Set `DJANGO_HTTPS=true` only after HTTPS proxying is configured.

SQLite persists in the named `sqlite_data` volume; **do not run `docker compose down -v`**. Back up the volume before migration or deployment. Do not run multiple Django replicas with SQLite. Container replacement alone does not ensure zero downtime; protect releases with tests, backups, health checks and a rollback plan.

CI workflow performs Django checks, migration consistency check, API tests, React build, and Docker builds. The frontend uses `npm install` because the supplied project did not include a lockfile; commit a generated `package-lock.json` when network access is available to enable `npm ci` reproducibility. **It does not auto-deploy** until VM credentials, registry and a safe deployment workflow are configured. This avoids accidentally overwriting the existing Azure project.

Admin static files served by WhiteNoise. Product data can be entered via `/admin/` after creating a superuser. JWT access token remains in browser localStorage, a known security tradeoff for this demo.
