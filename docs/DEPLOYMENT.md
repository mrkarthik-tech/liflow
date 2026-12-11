# LIFLOW Production Deployment Guide

1. **Secrets**: Generate a 64+ character `SECRET_KEY` and configure `CORS_ORIGINS` to your production domain.
2. **Database**: Use PostgreSQL 16 (`postgresql+psycopg2://...`) and run `alembic upgrade head`.
3. **Containers**: Run `docker compose up --build -d` to start PostgreSQL, Redis, FastAPI backend, Celery worker/beat, and Nginx frontend.
4. **HTTPS**: Terminate TLS with Caddy or Nginx + Certbot in front of port 80/8000.
