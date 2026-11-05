# SmartEdu System 🎓

A modern, full-stack Academic Management & Student Mentoring Platform built with **FastAPI**, **React 19**, **Vite**, and **TailwindCSS**.

---

## 🌟 Key Features

- **Multi-Role Access Control (RBAC):** Dedicated views and permissions for **Admins**, **Mentors**, and **Students**.
- **Interactive Dashboards:** Real-time metrics, quick shortcuts, announcements, and activity feeds tailored to each role.
- **Notice Board:** Categorized institutional notices with administrative publishing, editing, and deletion capabilities.
- **Placement & Internship Portal:** Job openings, eligibility criteria, student applications, and PDF resume upload integration.
- **Course & Enrollment Management:** Browse courses, view syllabi, and track student enrollments.
- **Performance & Analytics:** Academic tracking, CGPA analysis, grade records, and visual charts.
- **Attendance & Timetable:** Course schedules, class timetables, and attendance history.
- **Internal Messaging:** Secure communication between students, mentors, and administrators.
- **Authentication & Security:** JWT-based stateless authentication with password hashing using bcrypt.

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** React 19 + Vite 8
- **Styling:** TailwindCSS v4
- **Routing:** React Router v7
- **Icons:** Lucide React
- **Data Visualization:** Recharts
- **PDF Generation:** jsPDF + AutoTable

### Backend
- **Framework:** FastAPI
- **ASGI Server:** Uvicorn
- **ORM & Database:** SQLAlchemy with SQLite (production-ready for PostgreSQL/MySQL)
- **Authentication:** JWT (python-jose) + bcrypt (passlib)
- **Validation:** Pydantic v2

---

## 📁 Project Structure

```text
SmartEduSystem/
├── backend/                  # FastAPI backend server
│   ├── auth.py               # Password hashing & JWT helpers
│   ├── database.py           # SQLAlchemy engine & session config
│   ├── init_db.py            # Database tables creation & demo seeding
│   ├── main.py               # REST API endpoints & route handlers
│   ├── models.py             # SQLAlchemy database models
│   ├── requirements.txt      # Python dependencies
│   ├── .env.example          # Backend environment variables template
│   └── uploads/              # Uploaded documents (resumes, attachments)
├── frontend/                 # React (Vite) client application
│   ├── src/
│   │   ├── api/              # Axios API clients & interceptors
│   │   ├── components/       # Shared UI components (Layout, Sidebar, Navbar)
│   │   ├── pages/            # Page components (Dashboard, Notices, Placements, etc.)
│   │   ├── utils/            # Animations and helpers
│   │   └── App.jsx           # Main routing & state logic
│   ├── package.json          # Node dependencies & build scripts
│   ├── vite.config.js        # Vite build configuration
│   └── .env.example          # Frontend environment variables template
├── Start-SmartEdu.bat        # Windows 1-click startup script (Backend + Frontend)
├── Start-Legacy-SmartEdu.bat # Legacy static HTML prototype launcher
└── README.md                 # Project documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18 or higher)
- **Python** (3.9 or higher)
- **Git**

---

### Option 1: 1-Click Launch (Windows)
Double-click `Start-SmartEdu.bat` in the root folder. It will automatically:
1. Start the FastAPI backend on `http://127.0.0.1:8000`
2. Start the Vite React frontend on `http://localhost:5173`
3. Launch your default browser to `http://localhost:5173`

---

### Option 2: Manual Setup

#### 1. Backend Setup (FastAPI)
```bash
# Navigate to the backend directory
cd backend

# Create and activate a virtual environment (optional but recommended)
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Configure environment variables
copy .env.example .env

# Run database setup (creates tables and seeds demo accounts)
python init_db.py

# Start the Uvicorn server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
- API Base URL: `http://127.0.0.1:8000`
- Interactive API Documentation: `http://127.0.0.1:8000/docs`

#### 2. Frontend Setup (React + Vite)
```bash
# In a new terminal, navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# (Optional) Configure environment variables
copy .env.example .env

# Start the development server
npm run dev
```
- Application Web URL: `http://localhost:5173`

---

## 🔑 Demo Login Accounts

Pre-seeded accounts are available for testing:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartedu.com` | `Admin@12345` |
| **Mentor** | `mentor@smartedu.com` | `Mentor@12345` |
| **Student** | `student@smartedu.com` | `Student@12345` |

*(You can also use the one-click demo login buttons directly on the login screen).*

---

## 🔒 Security & Environment Variables

- Never commit `.env` or production secrets to Git. Templates with dummy values are provided in `.env.example`.
- In production, set a strong random `SECRET_KEY` in `backend/.env`.
- Database storage (`smartedu.db`) and user uploads (`uploads/resumes/*`) are excluded from version control via `.gitignore`.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
