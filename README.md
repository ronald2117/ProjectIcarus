# Project Icarus — Full Stack Login App

A full-stack web application with:

- **Backend**: ASP.NET Core 8 Web API
- **Frontend**: React 18 + Vite
- **Database**: SQL Server (LocalDB for development)
- **Auth**: JWT Bearer tokens
- **ORM**: Entity Framework Core 8 with Migrations
- **Password hashing**: BCrypt

---

## Getting Started

### Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8)
- [Node.js 18+](https://nodejs.org/)
- [SQL Server LocalDB](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/sql-server-express-localdb) (included with Visual Studio)
- [dotnet-ef CLI tool](https://learn.microsoft.com/en-us/ef/core/cli/dotnet): `dotnet tool install --global dotnet-ef`

---

### Backend Setup

```bash
cd backend/ProjectIcarus.Api

# Restore packages
dotnet restore

# Run using the HTTP profile (no SSL certificate required)
dotnet run --launch-profile http
```

> API runs at `http://localhost:5051`  
> Swagger UI: `http://localhost:5051/swagger`

---

### Frontend Setup

```bash
cd frontend

# 1. Copy .env.example → .env
copy .env.example .env

# 2. Install dependencies
npm install

# 3. Start dev server
npm run dev
```

> App runs at `http://localhost:5173`

---

### Sensitive Data (.env files)

| File | Purpose | Git-tracked? |
|------|---------|-------------|
| `backend/ProjectIcarus.Api/.env` | DB connection string, JWT secret | ❌ No |
| `backend/ProjectIcarus.Api/.env.example` | Template | ✅ Yes |
| `frontend/.env` | API base URL | ❌ No |
| `frontend/.env.example` | Template | ✅ Yes |

---

### API Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|--------------|-------------|
| `POST` | `/api/auth/register` | No | Register new user |
| `POST` | `/api/auth/login` | No | Login, returns JWT |
| `GET` | `/api/auth/me` | Yes (Bearer) | Get current user info |

---

### Database Migrations

```bash
cd backend/ProjectIcarus.Api

# Create a new migration
dotnet ef migrations add <MigrationName>

# Apply migrations manually
dotnet ef database update

# Revert last migration
dotnet ef migrations remove
```

Migrations are also **automatically applied** when `dotnet run` is executed in Development mode.
