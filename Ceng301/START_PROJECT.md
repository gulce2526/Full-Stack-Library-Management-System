# HOW TO START THE PROJECT

## Every time you start the project, run these commands:
```bash
# 1. Start Docker containers
docker-compose up -d

# 2. Check if everything is running
docker-compose ps

# 3. If you see any issues with CSS/images not loading:
docker-compose down
docker-compose up -d --force-recreate

# 4. Access the application:
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# PG admin: http://localhost:5050
# Host name/address: db (Docker ağı içerisinde bu isimle tanımlıydı).
# Port: 5432
# Maintenance database: ceng301
# Username: postgres
# Password: postgres
```

## If Images Don't Show After Restart:

**DO NOT change the database!** The issue is usually browser cache.

1. Hard refresh browser: `Ctrl + Shift + F5` (Windows) or `Cmd + Shift + R` (Mac)
2. If still broken: `docker-compose down && docker-compose up -d --force-recreate`

## Database Image Paths:

Books should have TWO types of image URLs:
- External (OpenLibrary): `https://covers.openlibrary.org/...`
- Uploaded (Admin Panel): `/static/images/filename.jpg`

**NEVER run UPDATE queries on image_url unless you know exactly what you're doing!**