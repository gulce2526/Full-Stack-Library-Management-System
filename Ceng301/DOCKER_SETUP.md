# Docker Setup Guide - Ceng301 Library Management System

## 🐳 Project Structure

```
Ceng301/
├── backend/                    # Backend application
│   ├── app/                   # FastAPI application
│   ├── static/images/         # Uploaded book covers
│   ├── Dockerfile             # Backend container config
│   ├── .dockerignore
│   ├── requirements.txt
│   ├── init_db.py
│   └── .env
├── docker-compose.yml         # Multi-container orchestration
└── DOCKER_SETUP.md           # This file
```

## 🚀 Quick Start

### 1. Start the Application

```bash
docker-compose up -d
```

This will:
- Pull PostgreSQL 15 image
- Build the FastAPI backend
- Create database with tables
- Seed initial data (roles, admin user, sample data)
- Start both services

### 2. Check Service Status

```bash
docker-compose ps
```

You should see:
- `ceng301-db` (PostgreSQL) - Port 5432
- `ceng301-backend` (FastAPI) - Port 8000

### 3. View Logs

```bash
# All services
docker-compose logs -f

# Backend only
docker-compose logs -f backend

# Database only
docker-compose logs -f db
```

### 4. Access the Application

- **API**: http://localhost:8000
- **API Docs (Swagger)**: http://localhost:8000/docs
- **API Docs (ReDoc)**: http://localhost:8000/redoc

**Default Admin Credentials**:
- Email: `admin@ceng301.com`
- Password: `admin123`

## 🛠️ Docker Commands

### Start Services

```bash
# Start in detached mode
docker-compose up -d

# Start with build (if code changed)
docker-compose up -d --build

# Start and view logs
docker-compose up
```

### Stop Services

```bash
# Stop containers (keeps data)
docker-compose stop

# Stop and remove containers (keeps volumes)
docker-compose down

# Stop and remove everything including volumes (⚠️ deletes data)
docker-compose down -v
```

### Rebuild Services

```bash
# Rebuild backend after code changes
docker-compose build backend

# Force rebuild without cache
docker-compose build --no-cache backend

# Rebuild and restart
docker-compose up -d --build
```

### Execute Commands in Containers

```bash
# Access backend container shell
docker-compose exec backend bash

# Access database
docker-compose exec db psql -U postgres -d ceng301

# Run database initialization manually
docker-compose exec backend python init_db.py
```

## 📊 Database Management

### Access PostgreSQL

```bash
docker-compose exec db psql -U postgres -d ceng301
```

### Backup Database

```bash
docker-compose exec db pg_dump -U postgres ceng301 > backup.sql
```

### Restore Database

```bash
docker-compose exec -T db psql -U postgres -d ceng301 < backup.sql
```

### Reset Database

```bash
# Stop services
docker-compose down

# Remove database volume
docker volume rm ceng301_postgres_data

# Start fresh
docker-compose up -d
```

## 🔧 Environment Variables

Environment variables are set in [docker-compose.yml](docker-compose.yml):

```yaml
environment:
  DATABASE_URL: postgresql+asyncpg://postgres:postgres@db:5432/ceng301
  SECRET_KEY: your-super-secret-key-change-this-in-production
  ACCESS_TOKEN_EXPIRE_MINUTES: 30
  DEBUG: "True"
```

For production, create a `.env` file in the root directory:

```env
POSTGRES_PASSWORD=secure_password
SECRET_KEY=super-secret-production-key
DEBUG=False
```

And update docker-compose.yml to use:

```yaml
env_file:
  - .env
```

## 📝 Development Workflow

### Hot Reload

The backend supports hot reload - code changes automatically restart the server:

```bash
# Edit files in backend/app/
# Changes are reflected immediately
```

### View Real-time Logs

```bash
docker-compose logs -f backend
```

### Install New Dependencies

```bash
# Add package to backend/requirements.txt
# Then rebuild
docker-compose down
docker-compose up -d --build backend
```

## 🧪 Testing the API

### Using Swagger UI

1. Go to http://localhost:8000/docs
2. Click "Authorize" button
3. Login with:
   - Username: `admin@ceng301.com`
   - Password: `admin123`
4. Test endpoints

### Using curl

```bash
# Login
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@ceng301.com", "password": "admin123"}'

# Get books
curl -X GET "http://localhost:8000/books" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Create book (with image upload)
curl -X POST "http://localhost:8000/books" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "name=1984" \
  -F "author_id=1" \
  -F "categorie_id=1" \
  -F "stock=10" \
  -F "available_count=10" \
  -F "page_num=328" \
  -F "release_date=1949" \
  -F "description=Dystopian novel" \
  -F "image=@book_cover.jpg"
```

## 🔍 Troubleshooting

### Port Already in Use

```bash
# Check what's using port 8000
sudo lsof -i :8000

# Check what's using port 5432
sudo lsof -i :5432

# Change ports in docker-compose.yml if needed
```

### Database Connection Failed

```bash
# Check database is healthy
docker-compose ps

# View database logs
docker-compose logs db

# Restart database
docker-compose restart db
```

### Backend Not Starting

```bash
# View backend logs
docker-compose logs backend

# Check if database is ready
docker-compose exec db pg_isready -U postgres

# Rebuild backend
docker-compose up -d --build backend
```

### Import Errors

```bash
# Rebuild without cache
docker-compose build --no-cache backend
docker-compose up -d
```

## 🎯 Production Deployment

### Security Checklist

- [ ] Change `SECRET_KEY` to a strong random value
- [ ] Set `DEBUG=False`
- [ ] Use strong database password
- [ ] Configure CORS origins to specific domains
- [ ] Use HTTPS with reverse proxy (nginx)
- [ ] Enable PostgreSQL SSL
- [ ] Set up proper backups
- [ ] Use environment variables for secrets
- [ ] Implement rate limiting
- [ ] Add monitoring and logging

### Sample nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /static/ {
        alias /path/to/static/;
    }
}
```

## 📦 Volumes

- `postgres_data`: Persists database data
- `static_files`: Persists uploaded book images

To view volumes:

```bash
docker volume ls
```

## 🎓 Next Steps

1. Start the services: `docker-compose up -d`
2. Check logs: `docker-compose logs -f`
3. Access docs: http://localhost:8000/docs
4. Login as admin and explore endpoints
5. Build your React frontend

## 📚 Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
