# Taskly — Team Task Manager

A modern, full-stack team task management web app with role-based access control, project tracking, and real-time task progress.

**Stack:** React + Vite + Tailwind (frontend) · FastAPI + Motor/MongoDB (backend) · JWT auth · Railway-ready.

---

## ✨ Features

- **Authentication** — JWT-based login/signup with bcrypt password hashing, persistent sessions
- **Role-based access** — Admin (full control) and Member (read + own-task updates)
- **Projects** — Create, edit, delete, with team members, deadlines, and live progress %
- **Tasks** — 6 statuses (Pending, Ongoing, Submitted, Completed, Rejected, Skipped), priorities, assignees, deadlines
- **Teams** — Reusable groupings of members
- **Dashboard** — Stat cards, completion rate, overdue tracking, recent activity
- **Modern UI** — Black + purple theme, glassmorphism, dark/light mode toggle, responsive, animated

---

## 📁 Project structure

```
Team-task-Track-Manager/
├── backend/
│   ├── app/
│   │   ├── core/         # config, database, security, deps
│   │   ├── routes/       # auth, users, projects, tasks, teams, dashboard
│   │   ├── schemas/      # Pydantic models
│   │   └── main.py       # FastAPI entry point
│   ├── requirements.txt
│   ├── Procfile
│   ├── railway.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/   # Sidebar, Navbar, Modal, ProtectedRoute, ...
│   │   ├── context/      # AuthContext, ThemeContext
│   │   ├── pages/        # Login, Signup, Dashboard, Projects, Tasks, Teams
│   │   ├── utils/        # api.js (axios instance)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Local setup

### 1. Prerequisites

- Python 3.10+
- Node.js 18+
- A MongoDB connection string (local or [MongoDB Atlas](https://www.mongodb.com/atlas) — free tier works)

### 2. MongoDB Atlas (recommended)

1. Sign in at https://www.mongodb.com/atlas → create a free **M0** cluster.
2. **Database Access** → Add a user with a password.
3. **Network Access** → Add IP `0.0.0.0/0` (allow from anywhere) — required for Railway.
4. **Connect** → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

### 3. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env              # Windows: copy .env.example .env
# Now edit .env and paste your MONGO_URI and a random JWT_SECRET

uvicorn app.main:app --reload --port 8000
```

Backend runs at **http://localhost:8000**. Swagger docs at **http://localhost:8000/docs**.

### 4. Frontend

```bash
cd frontend
npm install

cp .env.example .env              # Windows: copy .env.example .env
# .env should contain: VITE_API_URL=http://localhost:8000

npm run dev
```

Frontend runs at **http://localhost:5173**.

### 5. First-time use

1. Open http://localhost:5173/signup
2. Create the **first user as Admin** (you'll only get the admin toggle on signup)
3. Sign up additional users as Members (or Admins) to test the team flow
4. Log in as the Admin → create a project → add members → create tasks → assign them
5. Log in as a Member → you'll only see your assigned projects/tasks and can update only your own task statuses

---

## ☁️ Railway deployment

You will deploy **two services** on Railway from the same repo: one for the backend, one for the frontend.

### Step 1 — Push the repo to GitHub

```bash
cd Team-task-Track-Manager
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Step 2 — Deploy the backend

1. Go to https://railway.app → **New Project** → **Deploy from GitHub repo** → pick your repo.
2. After it's created, open the service → **Settings**:
   - **Root Directory**: `backend`
   - **Build Command**: leave blank (Nixpacks auto-detects Python)
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. **Variables** tab → add:
   ```
   MONGO_URI=<your Atlas connection string>
   DB_NAME=team_task_manager
   JWT_SECRET=<a long random string>
   JWT_ALGORITHM=HS256
   JWT_EXPIRE_MINUTES=10080
   CORS_ORIGINS=https://<your-frontend>.up.railway.app
   ```
   (You'll set `CORS_ORIGINS` properly after deploying the frontend.)
4. **Settings → Networking** → **Generate Domain**. Note the URL, e.g. `https://taskly-api.up.railway.app`.

### Step 3 — Deploy the frontend

1. In the same Railway project → **New Service** → **GitHub Repo** → pick the same repo again.
2. Open the service → **Settings**:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run preview`
3. **Variables** tab → add:
   ```
   VITE_API_URL=https://<your-backend>.up.railway.app
   ```
   ⚠️ Vite bakes env vars in at build time — if you change `VITE_API_URL`, redeploy.
4. **Settings → Networking** → **Generate Domain**. Note the URL.
5. Go back to the **backend** service and update its `CORS_ORIGINS` variable to your frontend's full URL. Redeploy the backend.

You now have a live URL for both. 🎉

---

## 🔐 API reference

All routes are prefixed with `/api`. Authenticated routes require an `Authorization: Bearer <token>` header.

### Authentication (`/api/auth`)

| Method | Path | Auth | Body | Description |
|---|---|---|---|---|
| POST | `/signup` | — | `{name, email, password, role}` | Create user, returns JWT |
| POST | `/login` | — | `{email, password}` | Returns JWT |
| GET | `/me` | ✓ | — | Current user info |

### Users (`/api/users`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | ✓ | List all users (for assignee/member pickers) |

### Projects (`/api/projects`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | ✓ | List projects (admin: all; member: their own) |
| GET | `/{id}` | ✓ | Get one project |
| POST | `/` | Admin | Create project |
| PUT | `/{id}` | Admin | Update project |
| DELETE | `/{id}` | Admin | Delete project (cascades tasks) |

### Tasks (`/api/tasks`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/?project_id=<opt>` | ✓ | List tasks |
| GET | `/{id}` | ✓ | Get one task |
| POST | `/` | Admin | Create task |
| PUT | `/{id}` | Admin | Full update |
| PATCH | `/{id}/status` | ✓ | Update status (admin: any; member: own only) |
| DELETE | `/{id}` | Admin | Delete task |

### Teams (`/api/teams`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | ✓ | List teams |
| POST | `/` | Admin | Create team |
| PUT | `/{id}` | Admin | Update team |
| DELETE | `/{id}` | Admin | Delete team |

### Dashboard (`/api/dashboard`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/stats` | ✓ | Aggregated counts + recent activity |

---

## 🛡️ Role-based permissions

| Action | Admin | Member |
|---|---|---|
| Sign up / log in | ✓ | ✓ |
| View dashboard | ✓ | ✓ (scoped) |
| Create / delete project | ✓ | ✗ |
| View project | All | Only if a member |
| Create / delete task | ✓ | ✗ |
| Update **any** task status | ✓ | ✗ |
| Update **own** task status | ✓ | ✓ |
| Create / manage teams | ✓ | ✗ |

---

## 🧪 Quick smoke test

```bash
# Backend health
curl http://localhost:8000/health

# Signup
curl -X POST http://localhost:8000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@test.com","password":"secret123","role":"admin"}'
```

---

## 📝 Environment variables reference

### Backend (`backend/.env`)

| Var | Required | Example |
|---|---|---|
| `MONGO_URI` | ✓ | `mongodb+srv://user:pass@cluster.mongodb.net` |
| `DB_NAME` | — | `team_task_manager` |
| `JWT_SECRET` | ✓ | a long random string |
| `JWT_ALGORITHM` | — | `HS256` |
| `JWT_EXPIRE_MINUTES` | — | `10080` (7 days) |
| `CORS_ORIGINS` | — | `https://your-frontend.up.railway.app` (comma-separated) |
| `PORT` | — | `8000` (Railway sets this automatically) |

### Frontend (`frontend/.env`)

| Var | Required | Example |
|---|---|---|
| `VITE_API_URL` | ✓ | `https://your-backend.up.railway.app` |

---

## 🧰 Tech stack

- **Frontend:** React 18, Vite 5, Tailwind CSS 3, Axios, React Router v6, Lucide Icons, Framer Motion, react-hot-toast
- **Backend:** FastAPI, Motor (async MongoDB), Pydantic v2, python-jose (JWT), passlib + bcrypt
- **Database:** MongoDB (Atlas)
- **Deployment:** Railway

---

## 📄 License

MIT — free to use for internship submissions, learning, and your own projects.
