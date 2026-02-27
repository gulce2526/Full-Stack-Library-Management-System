# 📚 Library Management System (Full Stack)

<div align="center">

![Status](https://img.shields.io/badge/status-production--ready-success)
![Docker](https://img.shields.io/badge/docker-ready-blue)
![License](https://img.shields.io/badge/license-CENG301-orange)

**A modern, production-ready library management system with comprehensive admin panel and user-friendly interface.**

[Features](#-features) • [Quick Start](#-quick-start) • [Architecture](#-architecture) • [API Docs](#-api-documentation)

</div>

---

## 🎯 Features

### 🌐 Public Features
- **Browse Books**: Search and filter by category, author, or book name
- **Top & New Books**: Discover most popular and recently added books
- **User Registration**: Create account with email verification
- **JWT Authentication**: Secure login with token-based auth

### 👤 User Features
- **Rent Books**: Borrow available books with 14-day rental period
- **Return Books**: Easy return process with automatic availability update
- **Rental History**: Track active and past rentals
- **User Dashboard**: View rental statistics and overdue alerts
- **Profile Management**: Update address and phone number

### 🛡️ Admin Panel
- **📖 Book Management**: Create, delete, and manage book inventory with image uploads
- **👥 User Management**: View and manage user accounts
- **✍️ Author Management**: Add and remove authors
- **📂 Category Management**: Organize books by categories
- **📊 Rental Oversight**: Monitor all rentals, track returns, and view rental history
- **Real-time Statistics**: Dashboard with system-wide metrics

---

## 🚀 Quick Start

### Prerequisites

- **Docker** 20.10+ ([Install Docker](https://docs.docker.com/get-docker/))
- **Docker Compose** 2.0+ ([Install Compose](https://docs.docker.com/compose/install/))

### The "Magic" Command ✨

```bash
# Clone the repository
git clone https://github.com/yourusername/Ceng301.git
cd Ceng301

# Start everything with one command
docker compose up --build
```

**That's it!** 🎉 The application is now running:

### System Entry Points

| Service | URL | Description |
|---------|-----|-------------|
| 🌐 **Client App (Testing)** | http://localhost:80 | Nginx-served React app |
| 🎨 **Main Frontend** | http://localhost:3000 | Development server (if running separately) |
| 🔧 **Backend API Docs** | http://localhost:8000/docs | Interactive Swagger UI |
| 📖 **API ReDoc** | http://localhost:8000/redoc | Alternative API documentation |
| 📊 **Database** | localhost:5432 | PostgreSQL database |

### Admin Setup (Critical)

⚠️ **No default credentials exist!** The database is initialized with schema only (no seed data).

**To create your first admin user:**

1. **Register a new account** via the frontend:
   - Go to http://localhost:3000 or http://localhost:80
   - Click "Register" and create an account with your email

2. **Promote your account to admin** using the promotion script:
   ```bash
   # Find your backend container name
   docker ps

   # Promote user to admin (replace with your values)
   docker exec -it <backend_container_name> python3 promote_to_admin.py -e your_email@example.com
   ```

   Example:
   ```bash
   docker exec -it ceng301-backend-1 python3 promote_to_admin.py -e admin@example.com
   ```

3. **Log out and log back in** to see the admin panel

💡 **Tip**: The backend container name usually follows the pattern: `{folder_name}-backend-1`

---

## 🏗️ Architecture

### Overview

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Browser   │────────▶│   Nginx     │         │  PostgreSQL │
│             │         │  (Port 80)  │         │  (Port 5432)│
└─────────────┘         └─────────────┘         └─────────────┘
                              │                         ▲
                              │ Static Files            │
                              │                         │
                              ▼                         │
                        ┌─────────────┐                 │
                        │ React App   │                 │
                        │ (Vite Build)│                 │
                        └─────────────┘                 │
                              │                         │
                              │ Direct API Calls        │
                              │ (localhost:8000)        │
                              ▼                         │
                        ┌─────────────┐                 │
                        │   FastAPI   │─────────────────┘
                        │  (Port 8000)│  Raw SQL (psycopg2)
                        └─────────────┘
```

### Backend Stack 🔧

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Framework** | FastAPI 0.104.1 | High-performance web framework |
| **Database** | PostgreSQL 15 | Relational database with ACID compliance |
| **Database Driver** | psycopg2-binary 2.9.9 | Pure SQL queries with RealDictCursor |
| **Validation** | Pydantic V2 | Data validation with Python type hints |
| **Authentication** | OAuth2 + JWT | Secure token-based authentication |
| **Password Hashing** | bcrypt | Industry-standard password encryption |
| **Server** | Uvicorn | Lightning-fast ASGI server |

**Note**: This project uses **Raw SQL** instead of an ORM, providing better performance and more control over queries.

### Frontend Stack 🎨

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Framework** | React 18 | Modern UI library with hooks |
| **Language** | TypeScript | Type-safe JavaScript |
| **Build Tool** | Vite | Next-generation frontend tooling |
| **Styling** | Tailwind CSS v4 | Utility-first CSS framework |
| **Routing** | React Router v6 | Declarative routing for React |
| **Forms** | React Hook Form | Performant form validation |
| **HTTP Client** | Axios | Promise-based HTTP client |
| **Icons** | Lucide React | Beautiful & consistent icons |

### Infrastructure 🐳

- **Docker & Docker Compose**: Single-command deployment
- **Nginx**: Static file serving with SPA routing support
- **Direct API Access**: Frontend calls backend directly (no reverse proxy)
- **Multi-stage Builds**: Optimized production images

---

## 📋 Database Schema

### Tables

| Table | Description |
|-------|-------------|
| `roles` | User roles (admin, user) |
| `users` | User accounts with authentication |
| `authors` | Book authors |
| `categories` | Book categories/genres |
| `books` | Books with stock tracking and images |
| `rents` | Rental records with due dates |

### Relationships

```
users ─────┐
           ├──▶ roles (many-to-one)
           │
           └──▶ rents (one-to-many)
                  │
books ─────┬──────┘
           │
           ├──▶ authors (many-to-one)
           │
           └──▶ categories (many-to-one)
```

### Key Features

- ✅ **Soft Deletes**: Data is marked as deleted, not permanently removed
- ✅ **JOIN Queries**: Efficient multi-table queries with explicit JOINs
- ✅ **Timestamps**: Automatic creation and modification tracking
- ✅ **Referential Integrity**: Foreign key constraints enforced at database level
- ✅ **Rental Tracking**: Due dates, return dates, and overdue detection
- ✅ **RETURNING Clause**: All INSERT/UPDATE queries return created/updated data

---

## 📂 Project Structure

```
Ceng301/
├── backend/                      # FastAPI backend
│   ├── app/
│   │   ├── main.py              # Application entry point
│   │   ├── database.py          # Raw SQL connection with psycopg2
│   │   ├── schemas.py           # Pydantic schemas
│   │   ├── core/
│   │   │   ├── config.py        # Settings & environment variables
│   │   │   ├── security.py      # JWT & password hashing
│   │   │   └── dependencies.py  # Auth dependencies
│   │   └── routers/
│   │       ├── auth.py          # Login & registration (Raw SQL)
│   │       ├── books.py         # Book CRUD & search (Raw SQL)
│   │       ├── rentals.py       # Rent & return logic (Raw SQL)
│   │       ├── users.py         # User management (Raw SQL)
│   │       ├── authors.py       # Author management (Raw SQL)
│   │       └── categories.py    # Category management (Raw SQL)
│   ├── static/images/           # Uploaded book covers
│   ├── schema.sql               # Database schema (source of truth)
│   ├── Dockerfile               # Backend container config
│   ├── requirements.txt         # Python dependencies
│   ├── promote_to_admin.py      # Admin promotion utility (Raw SQL)
│   ├── verify_migration.py      # Migration verification script
│   └── .env                     # Environment variables
├── client/                      # React frontend
│   ├── src/
│   │   ├── main.tsx            # App entry point
│   │   ├── App.tsx             # Root component with routing
│   │   ├── components/         # Reusable UI components
│   │   ├── contexts/           # React context (auth)
│   │   ├── pages/              # Page components
│   │   │   ├── public/         # Public pages (login, books)
│   │   │   ├── user/           # User pages (dashboard, rentals)
│   │   │   └── admin/          # Admin panel pages
│   │   ├── services/           # API client services
│   │   ├── types/              # TypeScript type definitions
│   │   └── utils/              # Helper functions
│   ├── Dockerfile              # Multi-stage frontend build
│   ├── nginx.conf              # Nginx configuration
│   ├── .env.production         # Production environment variables
│   └── package.json            # Node dependencies
├── docker-compose.yml          # Orchestration config
├── promote_to_admin.py         # Admin promotion utility
└── README.md                   # This file
```

---

## 🔧 Admin Setup Guide

⚠️ **Important**: The database is initialized with **schema only** (no seed data or default users).

### Creating Your First Admin

1. **Start the application**:
   ```bash
   docker compose up --build
   ```

2. **Register a new account**:
   - Visit http://localhost:3000 or http://localhost:80
   - Click "Register" and create your account
   - Remember your email address

3. **Find your backend container name**:
   ```bash
   docker ps
   ```
   Look for a container name like `ceng301-backend-1`

4. **Promote yourself to admin**:
   ```bash
   docker exec -it <backend_container_name> python3 promote_to_admin.py -e your_email@example.com
   ```

   **Example**:
   ```bash
   docker exec -it ceng301-backend-1 python3 promote_to_admin.py -e admin@example.com
   ```

5. **Log out and log back in** to see the admin panel

### Promoting Additional Users

To promote any existing user to admin:

```bash
docker exec -it <backend_container_name> python3 promote_to_admin.py --email user@example.com
```

The script will:
- ✅ Check if the admin role exists
- ✅ Find the user by email
- ✅ Update their role to admin
- ✅ Show confirmation message

### Troubleshooting

If you get "User not found", the script will list available users to help you find the correct email.

---

## 📡 API Documentation

### Interactive API Docs

- **Swagger UI**: http://localhost:8000/docs (Interactive API testing)
- **ReDoc**: http://localhost:8000/redoc (Clean API documentation)

### Key Endpoints

#### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login and get JWT token

#### Books
- `GET /books` - List books (with filters: `category_id`, `author_id`, `search`)
- `GET /books/{id}` - Get book details
- `GET /books/top-10` - Top 10 most rented books
- `GET /books/newest` - 10 newest books
- `POST /books` - Create book (Admin only, with image upload)
- `DELETE /books/{id}` - Delete book (Admin only)

#### Rentals
- `POST /rentals` - Rent a book (Body: `{"book_id": 1}`)
- `POST /rentals/{id}/return` - Return a rented book
- `GET /rentals/my-rentals` - User's rental history
- `GET /rentals/active` - User's active rentals
- `GET /rentals/all` - All rentals (Admin only)

#### Users
- `GET /users/me` - Current user profile
- `GET /users/me/stats` - User rental statistics
- `PUT /users/me` - Update profile
- `DELETE /users/me` - Delete account
- `GET /users` - List all users (Admin only)
- `DELETE /users/{id}` - Delete user (Admin only)

#### Authors & Categories
- `GET /authors` - List all authors
- `POST /authors` - Create author (Admin only)
- `DELETE /authors/{id}` - Delete author (Admin only)
- `GET /categories` - List all categories
- `POST /categories` - Create category (Admin only)
- `DELETE /categories/{id}` - Delete category (Admin only)

### Example API Calls

**Register:**
```bash
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepass123",
    "name": "John Doe",
    "address": "123 Main St",
    "phone_num": "555-1234"
  }'
```

**Login:**
```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "securepass123"}'
```

**Search Books:**
```bash
curl "http://localhost:8000/books?search=1984"
curl "http://localhost:8000/books?category_id=1&author_id=2"
```

**Rent a Book:**
```bash
curl -X POST "http://localhost:8000/rentals" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"book_id": 1}'
```

---

## 🛠️ Development

### Viewing Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
```

### Accessing the Database

```bash
# Connect to PostgreSQL
docker compose exec db psql -U postgres -d ceng301

# Example queries
SELECT * FROM users;
SELECT * FROM books;
SELECT * FROM rents WHERE is_returned = false;
```

### Rebuilding Services

```bash
# Rebuild and restart
docker compose down
docker compose up -d --build

# Rebuild specific service
docker compose up -d --build backend
```

### Stopping Services

```bash
# Stop containers (keeps data)
docker compose stop

# Stop and remove containers (keeps volumes)
docker compose down

# Remove everything including data (⚠️ WARNING: Deletes all data!)
docker compose down -v
```

### Environment Variables

**Backend (.env):**
```bash
DATABASE_URL=postgresql://postgres:postgres@db:5432/ceng301
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
UPLOAD_DIR=static/images
```

**Note**: The DATABASE_URL format changed from `postgresql+asyncpg://` to `postgresql://` due to migration from SQLAlchemy to raw SQL (psycopg2).

**Frontend (.env.production):**
```bash
VITE_API_URL=http://localhost:8000
```

---

## 🔒 Security Features

- ✅ **bcrypt Password Hashing**: Industry-standard password encryption
- ✅ **JWT Authentication**: Stateless token-based auth
- ✅ **Role-Based Access Control (RBAC)**: Admin and User roles
- ✅ **Soft Deletes**: Data recovery capability
- ✅ **SQL Injection Protection**: Parameterized queries with psycopg2 (`%s` placeholders)
- ✅ **CORS Configuration**: Cross-origin request security
- ✅ **Optional Chaining**: Defensive programming in frontend
- ✅ **Transaction Management**: Automatic commit/rollback on success/error

---

## 🐛 Troubleshooting

### Port Already in Use

If port 80, 8000, or 5432 is already in use:

```bash
# Check what's using the port
sudo lsof -i :80
sudo lsof -i :8000

# Kill the process or change ports in docker-compose.yml
```

### Database Connection Issues

```bash
# Reset the database
docker compose down -v
docker compose up --build
```

### Frontend Build Errors

```bash
# Clear node_modules and rebuild
docker compose down
docker compose up --build frontend
```

### White Screen on Frontend

Check browser console and backend logs:
```bash
docker compose logs -f backend
```

Common causes:
- Backend not running
- CORS issues (check backend logs)
- API URL misconfiguration

---

## 📦 Database Initialization

The database is initialized with **schema only** via `schema.sql`:

### Default Tables Created
- ✅ `roles` - Pre-populated with 'admin' and 'user' roles
- ✅ `authors` - Empty (add via admin panel)
- ✅ `categories` - Empty (add via admin panel)
- ✅ `users` - Empty (register via frontend)
- ✅ `books` - Empty (add via admin panel)
- ✅ `rents` - Empty (created when users rent books)

### No Seed Data

⚠️ **Important Changes:**
- ❌ No default users or admin accounts
- ❌ No sample books, authors, or categories
- ✅ Only role definitions are pre-created
- ✅ Use the frontend to register and `promote_to_admin.py` to create admins

This ensures a clean, production-ready database with no test data.

---

## 🎓 Course Information

This project is part of the **CENG301** course assignment, demonstrating:

- ✅ Full-stack web development
- ✅ RESTful API design
- ✅ Database modeling with Raw SQL (PostgreSQL)
- ✅ Authentication & authorization
- ✅ Docker containerization
- ✅ Modern frontend development
- ✅ Production deployment practices
- ✅ SQL query optimization and parameterized queries

---

## 📄 License

This project is part of the CENG301 course assignment.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes using conventional commits (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Conventional Commit Format

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting)
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

---

## 🙏 Acknowledgments

- **FastAPI** for the amazing async web framework
- **React** for the powerful UI library
- **Docker** for containerization
- **PostgreSQL** for the robust database
- **Tailwind CSS** for the beautiful styling
- **CENG301 Team** for the project requirements and guidance

---

## 📞 Support

For issues and questions:

- 📖 Check the [API Documentation](http://localhost:8000/docs)
- 🐛 [Open an Issue](https://github.com/yourusername/Ceng301/issues)
- 📧 Contact: ceng301-team@example.com

---

<div align="center">

**Built with ❤️ for CENG301**

⭐ Star this repo if you found it helpful!

</div>
