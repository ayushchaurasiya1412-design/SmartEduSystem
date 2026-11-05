from fastapi import FastAPI, HTTPException, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session
import uuid
import os

# Import database and models
from database import get_db, engine, Base
import models as M
from auth import hash_password, verify_password, create_access_token
from init_db import init_database

# ── Directories ──────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(__file__)
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "resumes")
UPLOADS_ROOT = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(title="SmartEdu API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

if os.path.exists(UPLOADS_ROOT):
    app.mount("/uploads", StaticFiles(directory=UPLOADS_ROOT), name="uploads")

# ── Startup: ensure DB tables + demo data exist ───────────────────────────────
@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)
    init_database()

# Protected demo account IDs
DEMO_IDS = {"admin-001", "mentor-001", "student-001"}


# ============================================================
# PYDANTIC SCHEMAS  (request / response shapes)
# ============================================================

# ── Notices ──────────────────────────────────────────────────
class NoticeBase(BaseModel):
    title: str
    description: str
    file_url: Optional[str] = None
    date: Optional[str] = None
    category: Optional[str] = "General"

class NoticeOut(NoticeBase):
    id: str
    date: str
    category: str

class NoticeCreate(NoticeBase):
    pass

class NoticeUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    file_url: Optional[str] = None
    date: Optional[str] = None
    category: Optional[str] = None

# ── Placements ───────────────────────────────────────────────
class PlacementBase(BaseModel):
    company_name: str
    role: str
    location: str
    salary: str
    deadline: str
    description: str

class PlacementOut(PlacementBase):
    id: str

class PlacementCreate(PlacementBase):
    pass

class PlacementUpdate(BaseModel):
    company_name: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    salary: Optional[str] = None
    deadline: Optional[str] = None
    description: Optional[str] = None

# ── Applications ─────────────────────────────────────────────
class ApplicationCreate(BaseModel):
    jobId: str
    student_name: str
    student_email: str
    resume: Optional[str] = None
    cover_letter: str

class ApplicationOut(BaseModel):
    id: str
    jobId: str
    student_name: str
    student_email: str
    resume: Optional[str] = None
    cover_letter: str
    timestamp: str
    status: str

# ── Users ────────────────────────────────────────────────────
class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    status: str = "Active"

class UserCreate(BaseModel):
    name: str
    email: str
    role: str
    status: str = "Active"
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    password: Optional[str] = None

# ── Auth ─────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    status: str = "Active"
    token: str

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str

# ── Courses ──────────────────────────────────────────────────
class CourseBase(BaseModel):
    title: str
    description: str
    instructor: str
    duration: str
    level: str
    category: str
    thumbnail_color: Optional[str] = "#3b82f6"

class CourseOut(CourseBase):
    id: str
    enrolled_count: int = 0
    created_at: str

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    instructor: Optional[str] = None
    duration: Optional[str] = None
    level: Optional[str] = None
    category: Optional[str] = None
    thumbnail_color: Optional[str] = None

class EnrollmentOut(BaseModel):
    id: str
    course_id: str
    student_email: str
    enrolled_at: str
    progress: int = 0

# ── Messages ─────────────────────────────────────────────────
class MessageCreate(BaseModel):
    sender_email: str
    receiver_email: str
    subject: str
    body: str

class MessageOut(BaseModel):
    id: str
    sender_email: str
    receiver_email: str
    subject: str
    body: str
    timestamp: str
    is_read: bool = False

# ── Notifications ────────────────────────────────────────────
class NotificationOut(BaseModel):
    id: str
    message: str
    is_read: bool
    time: str

class NotificationCreate(BaseModel):
    message: str
    is_read: bool = False

# in-memory notifications (lightweight, non-critical)
notifications_db: list = []

def add_notification(message: str):
    notifications_db.append({
        "id": str(uuid.uuid4()),
        "message": message,
        "is_read": False,
        "time": datetime.now().isoformat()
    })

# ── Activity ─────────────────────────────────────────────────
class Activity(BaseModel):
    id: str
    type: str
    message: str
    time: str

activities_db: list = []

def log_activity(activity_type: str, message: str):
    activities_db.append({
        "id": str(uuid.uuid4()),
        "type": activity_type,
        "message": message,
        "time": datetime.now().isoformat()
    })

# ── Performance ──────────────────────────────────────────────
class SubjectPerformance(BaseModel):
    subject: str
    marks_obtained: int
    total_marks: int = 100
    attendance_percent: float = 0.0

class TimelinePerformance(BaseModel):
    month: str
    average_score: float

class StudentSubject(BaseModel):
    subject: str
    marks_obtained: int
    total_marks: int = 100
    attendance_percent: float = 0.0

class StudentPerformanceCreate(BaseModel):
    student_email: str
    student_name: str
    subjects: List[StudentSubject]
    timeline: List[TimelinePerformance] = []

# ── Attendance ───────────────────────────────────────────────
class AttendanceCreate(BaseModel):
    student_email: str
    student_name: str
    date: str
    subject: str
    status: str
    marked_by: str

class AttendanceUpdate(BaseModel):
    status: str

class AttendanceOut(BaseModel):
    id: str
    student_email: str
    student_name: str
    date: str
    subject: str
    status: str
    marked_by: str
    created_at: str

# ── Settings ─────────────────────────────────────────────────
class UserPreferencesOut(BaseModel):
    email_notifications: bool = True
    push_notifications: bool = True
    sms_notifications: bool = False
    theme: str = "light"
    language: str = "en"


# ============================================================
# HELPER – db row → dict for attendance
# ============================================================
def _att_out(r: M.AttendanceRecord) -> dict:
    user = {"name": r.user_id}  # fallback
    return {
        "id": r.id,
        "student_email": r.user.email if r.user else r.user_id,
        "student_name": r.user.name if r.user else r.user_id,
        "date": r.date,
        "subject": r.course or "",
        "status": r.status,
        "marked_by": r.marked_by or "",
        "created_at": r.created_at.isoformat() if r.created_at else "",
    }


# ============================================================
# FILE UPLOAD
# ============================================================

@app.post("/upload/resume")
async def upload_resume(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")
    MAX_SIZE = 5 * 1024 * 1024
    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File size must be under 5MB.")
    ext = os.path.splitext(file.filename)[1]
    unique_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    with open(file_path, "wb") as f:
        f.write(contents)
    return {"filename": unique_name, "original_name": file.filename, "url": f"/uploads/resumes/{unique_name}"}


# ============================================================
# AUTH
# ============================================================

@app.post("/auth/register", response_model=LoginResponse)
async def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if req.role not in ["student", "mentor", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role.")
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Name cannot be empty.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    if db.query(M.User).filter(M.User.email == req.email.lower().strip()).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    new_user = M.User(
        id=str(uuid.uuid4()),
        name=req.name.strip(),
        email=req.email.lower().strip(),
        password_hash=hash_password(req.password),
        role=req.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token({"sub": new_user.email, "role": new_user.role})
    log_activity("user", f"New {req.role} registered: {new_user.name}")
    return LoginResponse(id=new_user.id, name=new_user.name, email=new_user.email,
                         role=new_user.role, status="Active", token=token)


@app.post("/auth/login", response_model=LoginResponse)
async def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == req.email.lower().strip()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": user.email, "role": user.role})
    log_activity("user", f"{user.name} logged in")
    return LoginResponse(id=user.id, name=user.name, email=user.email,
                         role=user.role, status="Active", token=token)


# ============================================================
# ACTIVITIES
# ============================================================

@app.get("/activities")
async def get_activities():
    return sorted(activities_db, key=lambda x: x["time"], reverse=True)[:20]


# ============================================================
# NOTICES
# ============================================================

@app.get("/notices")
async def get_notices(db: Session = Depends(get_db)):
    rows = db.query(M.Notice).order_by(M.Notice.date.desc()).all()
    return [{"id": n.id, "title": n.title, "description": n.description,
             "file_url": n.file_url, "date": n.date, "category": n.category} for n in rows]

@app.post("/notices")
async def create_notice(notice_in: NoticeCreate, db: Session = Depends(get_db)):
    n = M.Notice(
        id=str(uuid.uuid4()),
        title=notice_in.title,
        description=notice_in.description,
        file_url=notice_in.file_url,
        date=notice_in.date or datetime.now().strftime("%Y-%m-%d"),
        category=notice_in.category or "General"
    )
    db.add(n); db.commit(); db.refresh(n)
    log_activity("notice", f"Notice created: {n.title}")
    return {"id": n.id, "title": n.title, "description": n.description,
            "file_url": n.file_url, "date": n.date, "category": n.category}

@app.put("/notices/{notice_id}")
async def update_notice(notice_id: str, data: NoticeUpdate, db: Session = Depends(get_db)):
    n = db.query(M.Notice).filter(M.Notice.id == notice_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notice not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(n, k, v)
    db.commit(); db.refresh(n)
    return {"id": n.id, "title": n.title, "description": n.description,
            "file_url": n.file_url, "date": n.date, "category": n.category}

@app.delete("/notices/{notice_id}")
async def delete_notice(notice_id: str, db: Session = Depends(get_db)):
    n = db.query(M.Notice).filter(M.Notice.id == notice_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notice not found")
    log_activity("notice", f"Notice deleted: {n.title}")
    db.delete(n); db.commit()
    return {"message": "Deleted successfully"}


# ============================================================
# PLACEMENTS
# ============================================================

@app.get("/placements")
async def get_placements(db: Session = Depends(get_db)):
    rows = db.query(M.Placement).order_by(M.Placement.created_at.desc()).all()
    return [{"id": p.id, "company_name": p.company_name, "role": p.role,
             "location": p.location, "salary": p.salary,
             "deadline": p.deadline, "description": p.description} for p in rows]

@app.post("/placements")
async def create_placement(data: PlacementCreate, db: Session = Depends(get_db)):
    p = M.Placement(id=str(uuid.uuid4()), **data.model_dump())
    db.add(p); db.commit(); db.refresh(p)
    log_activity("placement", f"New opportunity: {p.role} at {p.company_name}")
    return {"id": p.id, "company_name": p.company_name, "role": p.role,
            "location": p.location, "salary": p.salary,
            "deadline": p.deadline, "description": p.description}

@app.put("/placements/{placement_id}")
async def update_placement(placement_id: str, data: PlacementUpdate, db: Session = Depends(get_db)):
    p = db.query(M.Placement).filter(M.Placement.id == placement_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Placement not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit(); db.refresh(p)
    return {"id": p.id, "company_name": p.company_name, "role": p.role,
            "location": p.location, "salary": p.salary,
            "deadline": p.deadline, "description": p.description}

@app.delete("/placements/{placement_id}")
async def delete_placement(placement_id: str, db: Session = Depends(get_db)):
    p = db.query(M.Placement).filter(M.Placement.id == placement_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Placement not found")
    db.delete(p); db.commit()
    return {"message": "Deleted successfully"}


# ============================================================
# APPLICATIONS
# ============================================================

@app.post("/apply")
async def create_application(app_in: ApplicationCreate, db: Session = Depends(get_db)):
    # Resolve user_id from email
    user = db.query(M.User).filter(M.User.email == app_in.student_email).first()
    user_id = user.id if user else app_in.student_email

    new_app = M.Application(
        id=str(uuid.uuid4()),
        user_id=user_id,
        placement_id=app_in.jobId,
        name=app_in.student_name,
        email=app_in.student_email,
        cover_letter=app_in.cover_letter,
        resume_url=app_in.resume or "",
        status="Pending",
        applied_date=datetime.now().strftime("%Y-%m-%d")
    )
    db.add(new_app); db.commit(); db.refresh(new_app)
    log_activity("application", f"{app_in.student_name} applied for a placement opportunity.")
    return {"id": new_app.id, "jobId": new_app.placement_id,
            "student_name": new_app.name, "student_email": new_app.email,
            "resume": new_app.resume_url, "cover_letter": new_app.cover_letter,
            "timestamp": new_app.applied_date, "status": new_app.status}

@app.get("/applications/detailed")
async def get_detailed_applications(db: Session = Depends(get_db)):
    apps = db.query(M.Application).order_by(M.Application.created_at.desc()).all()
    result = []
    for a in apps:
        p = db.query(M.Placement).filter(M.Placement.id == a.placement_id).first()
        result.append({
            "id": a.id, "jobId": a.placement_id,
            "student_name": a.name, "student_email": a.email,
            "resume": a.resume_url, "cover_letter": a.cover_letter,
            "timestamp": a.applied_date, "status": a.status,
            "company_name": p.company_name if p else "Unknown",
            "job_role": p.role if p else "Unknown"
        })
    return result

@app.get("/applications")
async def get_applications(email: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(M.Application)
    if email:
        q = q.filter(M.Application.email == email)
    apps = q.order_by(M.Application.created_at.desc()).all()
    return [{"id": a.id, "jobId": a.placement_id,
             "student_name": a.name, "student_email": a.email,
             "resume": a.resume_url, "cover_letter": a.cover_letter,
             "timestamp": a.applied_date, "status": a.status} for a in apps]

@app.put("/applications/{app_id}/status")
async def update_application_status(app_id: str, status: str, db: Session = Depends(get_db)):
    a = db.query(M.Application).filter(M.Application.id == app_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Application not found")
    a.status = status
    db.commit(); db.refresh(a)
    log_activity("application", f"Application status updated to '{status}' for {a.name}")
    return {"id": a.id, "status": a.status, "student_name": a.name}


# ============================================================
# USERS
# ============================================================

@app.get("/users")
async def get_users(db: Session = Depends(get_db)):
    rows = db.query(M.User).all()
    return [{"id": u.id, "name": u.name, "email": u.email,
             "role": u.role, "status": "Active"} for u in rows]

@app.post("/users")
async def create_user(user_in: UserCreate, db: Session = Depends(get_db)):
    if db.query(M.User).filter(M.User.email == user_in.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = M.User(
        id=str(uuid.uuid4()),
        name=user_in.name,
        email=user_in.email,
        password_hash=hash_password(user_in.password),
        role=user_in.role
    )
    db.add(new_user); db.commit(); db.refresh(new_user)
    log_activity("user", f"New user created: {new_user.name} ({new_user.role})")
    return {"id": new_user.id, "name": new_user.name, "email": new_user.email,
            "role": new_user.role, "status": "Active"}

@app.put("/users/{user_id}")
async def update_user(user_id: str, user_update: UserUpdate, db: Session = Depends(get_db)):
    if user_id in DEMO_IDS:
        raise HTTPException(status_code=403, detail="Demo accounts cannot be modified.")
    u = db.query(M.User).filter(M.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if user_update.name is not None:    u.name = user_update.name
    if user_update.email is not None:   u.email = user_update.email
    if user_update.role is not None:    u.role = user_update.role
    if user_update.password:            u.password_hash = hash_password(user_update.password)
    db.commit(); db.refresh(u)
    log_activity("user", f"User updated: {u.name}")
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role, "status": "Active"}

@app.delete("/users/{user_id}")
async def delete_user(user_id: str, db: Session = Depends(get_db)):
    if user_id in DEMO_IDS:
        raise HTTPException(status_code=403, detail="Demo accounts cannot be deleted.")
    u = db.query(M.User).filter(M.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    name = u.name
    db.delete(u); db.commit()
    log_activity("user", f"User deleted: {name}")
    return {"message": "Deleted successfully"}


# ============================================================
# NOTIFICATIONS  (in-memory, lightweight)
# ============================================================

@app.get("/notifications")
async def get_notifications():
    return sorted(notifications_db, key=lambda x: x["time"], reverse=True)

@app.post("/notifications")
async def create_notification(notif_in: NotificationCreate):
    n = {"id": str(uuid.uuid4()), "message": notif_in.message,
         "is_read": notif_in.is_read, "time": datetime.now().isoformat()}
    notifications_db.append(n)
    return n

@app.put("/notifications/{notif_id}")
async def mark_notification_read(notif_id: str):
    for n in notifications_db:
        if n["id"] == notif_id:
            n["is_read"] = True
            return n
    raise HTTPException(status_code=404, detail="Notification not found")

@app.put("/notifications/mark-all-read")
async def mark_all_notifications_read():
    for n in notifications_db:
        n["is_read"] = True
    return {"message": "All notifications marked as read"}


# ============================================================
# COURSES
# ============================================================

@app.get("/courses")
async def get_courses(db: Session = Depends(get_db)):
    rows = db.query(M.Course).order_by(M.Course.created_at.desc()).all()
    result = []
    for c in rows:
        count = db.query(M.Enrollment).filter(M.Enrollment.course_id == c.id).count()
        result.append({
            "id": c.id, "title": c.title, "description": c.description,
            "instructor": c.instructor, "duration": getattr(c, "duration", "—"),
            "level": getattr(c, "level", "Beginner"),
            "category": getattr(c, "category", "General"),
            "thumbnail_color": getattr(c, "thumbnail_color", "#3b82f6"),
            "enrolled_count": count,
            "created_at": c.start_date or str(c.created_at)[:10]
        })
    return result

@app.post("/courses")
async def create_course(course_in: CourseCreate, db: Session = Depends(get_db)):
    c = M.Course(
        id=str(uuid.uuid4()),
        title=course_in.title,
        description=course_in.description,
        instructor=course_in.instructor,
        start_date=datetime.now().strftime("%Y-%m-%d"),
        end_date=datetime.now().strftime("%Y-%m-%d"),
    )
    db.add(c); db.commit(); db.refresh(c)
    log_activity("course", f"New course added: {c.title}")
    return {"id": c.id, "title": c.title, "description": c.description,
            "instructor": c.instructor, "duration": course_in.duration,
            "level": course_in.level, "category": course_in.category,
            "thumbnail_color": course_in.thumbnail_color,
            "enrolled_count": 0, "created_at": c.start_date}

@app.put("/courses/{course_id}")
async def update_course(course_id: str, data: CourseUpdate, db: Session = Depends(get_db)):
    c = db.query(M.Course).filter(M.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        if hasattr(c, k):
            setattr(c, k, v)
    db.commit(); db.refresh(c)
    count = db.query(M.Enrollment).filter(M.Enrollment.course_id == c.id).count()
    return {"id": c.id, "title": c.title, "description": c.description,
            "instructor": c.instructor, "enrolled_count": count,
            "created_at": c.start_date or str(c.created_at)[:10]}

@app.delete("/courses/{course_id}")
async def delete_course(course_id: str, db: Session = Depends(get_db)):
    c = db.query(M.Course).filter(M.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    db.delete(c); db.commit()
    return {"message": "Deleted successfully"}

@app.post("/courses/{course_id}/enroll")
async def enroll_in_course(course_id: str, student_email: str, db: Session = Depends(get_db)):
    c = db.query(M.Course).filter(M.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    user = db.query(M.User).filter(M.User.email == student_email).first()
    user_id = user.id if user else student_email
    existing = db.query(M.Enrollment).filter(
        M.Enrollment.course_id == course_id, M.Enrollment.user_id == user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled in this course")
    enroll = M.Enrollment(id=str(uuid.uuid4()), user_id=user_id,
                          course_id=course_id, progress=0)
    db.add(enroll); db.commit(); db.refresh(enroll)
    log_activity("course", f"{student_email} enrolled in {c.title}")
    return {"id": enroll.id, "course_id": course_id,
            "student_email": student_email, "enrolled_at": str(enroll.created_at)[:10], "progress": 0}

@app.get("/courses/enrollments")
async def get_enrollments(student_email: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(M.Enrollment)
    if student_email:
        user = db.query(M.User).filter(M.User.email == student_email).first()
        if user:
            q = q.filter(M.Enrollment.user_id == user.id)
    rows = q.all()
    result = []
    for e in rows:
        email = e.user.email if e.user else e.user_id
        result.append({"id": e.id, "course_id": e.course_id,
                        "student_email": email,
                        "enrolled_at": str(e.created_at)[:10],
                        "progress": e.progress})
    return result

@app.put("/courses/enrollments/{enrollment_id}/progress")
async def update_progress(enrollment_id: str, progress: int, db: Session = Depends(get_db)):
    e = db.query(M.Enrollment).filter(M.Enrollment.id == enrollment_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    e.progress = min(100, max(0, progress))
    db.commit(); db.refresh(e)
    return {"id": e.id, "progress": e.progress}


# ============================================================
# MESSAGES
# ============================================================

@app.get("/messages")
async def get_messages(email: str, db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == email).first()
    if not user:
        return {"inbox": [], "sent": []}
    inbox_rows = db.query(M.Message).filter(
        M.Message.recipient_id == user.id
    ).order_by(M.Message.created_at.desc()).all()
    sent_rows = db.query(M.Message).filter(
        M.Message.sender_id == user.id
    ).order_by(M.Message.created_at.desc()).all()

    def fmt(m: M.Message, is_inbox: bool) -> dict:
        sender = db.query(M.User).filter(M.User.id == m.sender_id).first()
        recipient = db.query(M.User).filter(M.User.id == m.recipient_id).first()
        return {
            "id": m.id,
            "sender_email": sender.email if sender else m.sender_id,
            "receiver_email": recipient.email if recipient else m.recipient_id,
            "subject": m.subject,
            "body": m.body,
            "timestamp": m.timestamp,
            "is_read": m.read
        }
    return {
        "inbox": [fmt(m, True) for m in inbox_rows],
        "sent": [fmt(m, False) for m in sent_rows]
    }

@app.post("/messages")
async def send_message(msg_in: MessageCreate, db: Session = Depends(get_db)):
    sender = db.query(M.User).filter(M.User.email == msg_in.sender_email).first()
    recipient = db.query(M.User).filter(M.User.email == msg_in.receiver_email).first()
    if not sender:
        raise HTTPException(status_code=404, detail="Sender not found")
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient not found")
    msg = M.Message(
        id=str(uuid.uuid4()),
        sender_id=sender.id,
        recipient_id=recipient.id,
        subject=msg_in.subject,
        body=msg_in.body,
        timestamp=datetime.now().isoformat(),
        read=False
    )
    db.add(msg); db.commit(); db.refresh(msg)
    return {"id": msg.id, "sender_email": msg_in.sender_email,
            "receiver_email": msg_in.receiver_email, "subject": msg.subject,
            "body": msg.body, "timestamp": msg.timestamp, "is_read": False}

@app.put("/messages/{message_id}/read")
async def mark_message_read(message_id: str, db: Session = Depends(get_db)):
    msg = db.query(M.Message).filter(M.Message.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    msg.read = True
    db.commit()
    return {"id": msg.id, "is_read": True}

@app.delete("/messages/{message_id}")
async def delete_message(message_id: str, db: Session = Depends(get_db)):
    msg = db.query(M.Message).filter(M.Message.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    db.delete(msg); db.commit()
    return {"message": "Deleted successfully"}

@app.get("/messages/unread-count")
async def get_unread_count(email: str, db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == email).first()
    if not user:
        return {"count": 0}
    count = db.query(M.Message).filter(
        M.Message.recipient_id == user.id, M.Message.read == False
    ).count()
    return {"count": count}


# ============================================================
# PERFORMANCE
# ============================================================

@app.get("/analysis")
async def get_performance_analysis(email: Optional[str] = None, db: Session = Depends(get_db)):
    """Return performance for a student, or mock data if no email given."""
    if not email:
        return _mock_performance()
    user = db.query(M.User).filter(M.User.email == email).first()
    if not user:
        return _mock_performance()
    records = db.query(M.StudentPerformanceRecord).filter(
        M.StudentPerformanceRecord.user_id == user.id
    ).all()
    if not records:
        return {**_mock_performance(), "student_email": email, "is_mock": True}
    subjects = []
    for r in records:
        subjects.append({
            "subject": r.subject,
            "marks_obtained": int(r.marks),
            "total_marks": int(r.total_marks),
            "attendance_percent": 90.0
        })
    total_obtained = sum(s["marks_obtained"] for s in subjects)
    total_possible = sum(s["total_marks"] for s in subjects)
    avg = round((total_obtained / total_possible * 100) if total_possible else 0, 1)
    return {
        "total_marks_obtained": total_obtained,
        "total_overall_marks": total_possible,
        "average_score_percent": avg,
        "overall_attendance_percent": 90.0,
        "subjects": subjects,
        "timeline": _mock_timeline(),
        "student_email": email,
        "is_mock": False
    }

def _mock_performance():
    return {
        "total_marks_obtained": 425, "total_overall_marks": 500,
        "average_score_percent": 85.0, "overall_attendance_percent": 92.5,
        "subjects": [
            {"subject": "Mathematics", "marks_obtained": 95, "total_marks": 100, "attendance_percent": 95.0},
            {"subject": "Physics", "marks_obtained": 82, "total_marks": 100, "attendance_percent": 88.5},
            {"subject": "Chemistry", "marks_obtained": 88, "total_marks": 100, "attendance_percent": 91.0},
            {"subject": "Computer Science", "marks_obtained": 98, "total_marks": 100, "attendance_percent": 98.0},
            {"subject": "English", "marks_obtained": 62, "total_marks": 100, "attendance_percent": 90.0},
        ],
        "timeline": _mock_timeline()
    }

def _mock_timeline():
    return [
        {"month": "Jan", "average_score": 75.5}, {"month": "Feb", "average_score": 78.2},
        {"month": "Mar", "average_score": 81.0}, {"month": "Apr", "average_score": 85.0},
        {"month": "May", "average_score": 83.5}, {"month": "Jun", "average_score": 87.0},
    ]

@app.get("/performance/student")
async def get_student_performance(email: str, db: Session = Depends(get_db)):
    return await get_performance_analysis(email=email, db=db)

@app.get("/performance/all")
async def get_all_performance(db: Session = Depends(get_db)):
    students = db.query(M.User).filter(M.User.role == "student").all()
    result = []
    for u in students:
        records = db.query(M.StudentPerformanceRecord).filter(
            M.StudentPerformanceRecord.user_id == u.id
        ).all()
        subjects = [{"subject": r.subject, "marks_obtained": int(r.marks),
                     "total_marks": int(r.total_marks), "attendance_percent": 90.0}
                    for r in records]
        result.append({
            "student_email": u.email, "student_name": u.name,
            "subjects": subjects,
            "updated_at": records[-1].created_at.isoformat() if records else None
        })
    return result

@app.post("/performance/student")
async def create_or_update_performance(data: StudentPerformanceCreate, updated_by: str,
                                        db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == data.student_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found")

    # Delete old records for this student
    db.query(M.StudentPerformanceRecord).filter(
        M.StudentPerformanceRecord.user_id == user.id
    ).delete()

    for s in data.subjects:
        rec = M.StudentPerformanceRecord(
            id=str(uuid.uuid4()),
            user_id=user.id,
            subject=s.subject,
            marks=float(s.marks_obtained),
            total_marks=float(s.total_marks),
            exam_type="Assignment",
            exam_date=datetime.now().strftime("%Y-%m-%d")
        )
        db.add(rec)

    db.commit()
    log_activity("performance", f"Performance updated for {data.student_name} by {updated_by}")
    return await get_performance_analysis(email=data.student_email, db=db)


# ============================================================
# ATTENDANCE
# ============================================================

@app.get("/attendance")
async def get_attendance(
    student_email: Optional[str] = None,
    subject: Optional[str] = None,
    date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    q = db.query(M.AttendanceRecord)
    if student_email:
        user = db.query(M.User).filter(M.User.email == student_email).first()
        if user:
            q = q.filter(M.AttendanceRecord.user_id == user.id)
    if subject:
        q = q.filter(M.AttendanceRecord.course.ilike(subject))
    if date:
        q = q.filter(M.AttendanceRecord.date == date)
    rows = q.order_by(M.AttendanceRecord.date.desc()).all()
    return [_att_out(r) for r in rows]

@app.post("/attendance")
async def mark_attendance(data: AttendanceCreate, db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == data.student_email).first()
    user_id = user.id if user else data.student_email

    # Upsert: one record per student+subject+date
    existing = db.query(M.AttendanceRecord).filter(
        M.AttendanceRecord.user_id == user_id,
        M.AttendanceRecord.course == data.subject,
        M.AttendanceRecord.date == data.date
    ).first()

    if existing:
        existing.status = data.status
        existing.marked_by = data.marked_by
        db.commit(); db.refresh(existing)
        return _att_out(existing)

    rec = M.AttendanceRecord(
        id=str(uuid.uuid4()),
        user_id=user_id,
        date=data.date,
        status=data.status,
        course=data.subject,
        marked_by=data.marked_by
    )
    db.add(rec); db.commit(); db.refresh(rec)
    log_activity("attendance", f"Attendance marked for {data.student_name} — {data.subject} on {data.date}")
    return _att_out(rec)

@app.put("/attendance/{record_id}")
async def update_attendance(record_id: str, update: AttendanceUpdate, db: Session = Depends(get_db)):
    rec = db.query(M.AttendanceRecord).filter(M.AttendanceRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")
    rec.status = update.status
    db.commit(); db.refresh(rec)
    return _att_out(rec)

@app.delete("/attendance/{record_id}")
async def delete_attendance(record_id: str, db: Session = Depends(get_db)):
    rec = db.query(M.AttendanceRecord).filter(M.AttendanceRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(rec); db.commit()
    return {"message": "Deleted"}

@app.get("/attendance/summary")
async def attendance_summary(student_email: str, db: Session = Depends(get_db)):
    user = db.query(M.User).filter(M.User.email == student_email).first()
    if not user:
        return []
    records = db.query(M.AttendanceRecord).filter(
        M.AttendanceRecord.user_id == user.id
    ).all()
    summary: dict = {}
    for r in records:
        s = summary.setdefault(r.course or "General", {
            "subject": r.course or "General",
            "present": 0, "absent": 0, "late": 0, "total": 0
        })
        s["total"] += 1
        if r.status == "Present":   s["present"] += 1
        elif r.status == "Absent":  s["absent"]  += 1
        elif r.status == "Late":    s["late"]    += 1
    for s in summary.values():
        s["percent"] = round(
            (s["present"] + 0.5 * s["late"]) / s["total"] * 100, 1
        ) if s["total"] else 0
    return list(summary.values())


# ============================================================
# SETTINGS / PREFERENCES
# ============================================================

@app.get("/settings/preferences/{user_id}")
async def get_preferences(user_id: str, db: Session = Depends(get_db)):
    prefs = db.query(M.UserPreferences).filter(M.UserPreferences.user_id == user_id).first()
    if not prefs:
        return {"email_notifications": True, "push_notifications": True,
                "sms_notifications": False, "theme": "light", "language": "en"}
    return {
        "email_notifications": prefs.email_notifications,
        "push_notifications": prefs.push_notifications,
        "sms_notifications": prefs.sms_notifications,
        "theme": prefs.theme,
        "language": prefs.language
    }

@app.put("/settings/preferences/{user_id}")
async def save_preferences(user_id: str, data: UserPreferencesOut, db: Session = Depends(get_db)):
    prefs = db.query(M.UserPreferences).filter(M.UserPreferences.user_id == user_id).first()
    if prefs:
        prefs.email_notifications = data.email_notifications
        prefs.push_notifications = data.push_notifications
        prefs.sms_notifications = data.sms_notifications
        prefs.theme = data.theme
        prefs.language = data.language
    else:
        prefs = M.UserPreferences(
            id=str(uuid.uuid4()),
            user_id=user_id,
            email_notifications=data.email_notifications,
            push_notifications=data.push_notifications,
            sms_notifications=data.sms_notifications,
            theme=data.theme,
            language=data.language
        )
        db.add(prefs)
    db.commit(); db.refresh(prefs)
    return {
        "email_notifications": prefs.email_notifications,
        "push_notifications": prefs.push_notifications,
        "sms_notifications": prefs.sms_notifications,
        "theme": prefs.theme,
        "language": prefs.language
    }


# ============================================================
# ASSIGNMENTS
# ============================================================

class AssignmentCreate(BaseModel):
    title: str
    description: str
    course: Optional[str] = ""
    due_date: str
    total_marks: float = 100.0

class AssignmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    course: Optional[str] = None
    due_date: Optional[str] = None
    total_marks: Optional[float] = None

class SubmissionCreate(BaseModel):
    file_url: Optional[str] = None
    notes: Optional[str] = None

class GradeSubmission(BaseModel):
    marks_awarded: float
    feedback: Optional[str] = None


def _fmt_assignment(a: M.Assignment, db: Session, viewer_id: Optional[str] = None) -> dict:
    """Serialize an assignment row with submission stats."""
    total_subs = len(a.submissions)
    graded_subs = sum(1 for s in a.submissions if s.status == "graded")
    my_sub = None
    if viewer_id:
        my_sub = next((s for s in a.submissions if s.student_id == viewer_id), None)

    return {
        "id": a.id,
        "title": a.title,
        "description": a.description,
        "course": a.course or "",
        "due_date": a.due_date,
        "total_marks": a.total_marks,
        "created_by": a.creator.name if a.creator else a.created_by,
        "created_at": str(a.created_at)[:10],
        "total_submissions": total_subs,
        "graded_submissions": graded_subs,
        # student-facing: their own submission status
        "my_submission": _fmt_submission(my_sub) if my_sub else None,
    }


def _fmt_submission(s: M.AssignmentSubmission) -> dict:
    if not s:
        return None
    return {
        "id": s.id,
        "assignment_id": s.assignment_id,
        "student_id": s.student_id,
        "student_name": s.student.name if s.student else s.student_id,
        "student_email": s.student.email if s.student else "",
        "file_url": s.file_url,
        "notes": s.notes,
        "status": s.status,
        "marks_awarded": s.marks_awarded,
        "feedback": s.feedback,
        "submitted_at": str(s.submitted_at)[:19].replace("T", " "),
        "graded_at": str(s.graded_at)[:19].replace("T", " ") if s.graded_at else None,
    }


# ── List assignments ──────────────────────────────────────────────────────────
@app.get("/assignments")
async def get_assignments(
    viewer_email: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Return all assignments. Optionally pass viewer_email so each item
    includes the viewer's own submission status."""
    viewer = db.query(M.User).filter(M.User.email == viewer_email).first() if viewer_email else None
    assignments = db.query(M.Assignment).order_by(M.Assignment.due_date.asc()).all()
    return [_fmt_assignment(a, db, viewer.id if viewer else None) for a in assignments]


# ── Create assignment (mentor / admin) ───────────────────────────────────────
@app.post("/assignments")
async def create_assignment(
    data: AssignmentCreate,
    creator_email: str,
    db: Session = Depends(get_db)
):
    creator = db.query(M.User).filter(M.User.email == creator_email).first()
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    if creator.role not in ("mentor", "admin"):
        raise HTTPException(status_code=403, detail="Only mentors/admins can create assignments")

    a = M.Assignment(
        id=str(uuid.uuid4()),
        title=data.title,
        description=data.description,
        course=data.course,
        due_date=data.due_date,
        total_marks=data.total_marks,
        created_by=creator.id,
    )
    db.add(a); db.commit(); db.refresh(a)
    # Reload with relationships
    a = db.query(M.Assignment).filter(M.Assignment.id == a.id).first()
    log_activity("assignment", f"New assignment '{a.title}' created by {creator.name}")
    return _fmt_assignment(a, db)


# ── Update assignment ─────────────────────────────────────────────────────────
@app.put("/assignments/{assignment_id}")
async def update_assignment(
    assignment_id: str,
    data: AssignmentUpdate,
    db: Session = Depends(get_db)
):
    a = db.query(M.Assignment).filter(M.Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(a, k, v)
    db.commit(); db.refresh(a)
    a = db.query(M.Assignment).filter(M.Assignment.id == assignment_id).first()
    return _fmt_assignment(a, db)


# ── Delete assignment ─────────────────────────────────────────────────────────
@app.delete("/assignments/{assignment_id}")
async def delete_assignment(assignment_id: str, db: Session = Depends(get_db)):
    a = db.query(M.Assignment).filter(M.Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found")
    db.delete(a); db.commit()
    return {"message": "Deleted successfully"}


# ── Student: submit assignment ────────────────────────────────────────────────
@app.post("/assignments/{assignment_id}/submit")
async def submit_assignment(
    assignment_id: str,
    data: SubmissionCreate,
    student_email: str,
    db: Session = Depends(get_db)
):
    a = db.query(M.Assignment).filter(M.Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found")

    student = db.query(M.User).filter(M.User.email == student_email).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Check if already submitted — update instead
    existing = db.query(M.AssignmentSubmission).filter(
        M.AssignmentSubmission.assignment_id == assignment_id,
        M.AssignmentSubmission.student_id == student.id,
    ).first()

    from datetime import date
    is_late = a.due_date < date.today().isoformat()

    if existing:
        existing.file_url = data.file_url
        existing.notes = data.notes
        existing.status = "late" if is_late else "submitted"
        existing.submitted_at = datetime.utcnow()
        db.commit(); db.refresh(existing)
        return _fmt_submission(existing)

    sub = M.AssignmentSubmission(
        id=str(uuid.uuid4()),
        assignment_id=assignment_id,
        student_id=student.id,
        file_url=data.file_url,
        notes=data.notes,
        status="late" if is_late else "submitted",
    )
    db.add(sub); db.commit(); db.refresh(sub)
    log_activity("assignment", f"{student.name} submitted '{a.title}'")
    return _fmt_submission(sub)


# ── Mentor/admin: get all submissions for an assignment ───────────────────────
@app.get("/assignments/{assignment_id}/submissions")
async def get_submissions(assignment_id: str, db: Session = Depends(get_db)):
    a = db.query(M.Assignment).filter(M.Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found")
    subs = db.query(M.AssignmentSubmission).filter(
        M.AssignmentSubmission.assignment_id == assignment_id
    ).all()
    return [_fmt_submission(s) for s in subs]


# ── Mentor/admin: grade a submission ─────────────────────────────────────────
@app.put("/assignments/submissions/{submission_id}/grade")
async def grade_submission(
    submission_id: str,
    data: GradeSubmission,
    db: Session = Depends(get_db)
):
    sub = db.query(M.AssignmentSubmission).filter(
        M.AssignmentSubmission.id == submission_id
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    # Validate marks don't exceed total
    a = db.query(M.Assignment).filter(M.Assignment.id == sub.assignment_id).first()
    if a and data.marks_awarded > a.total_marks:
        raise HTTPException(
            status_code=400,
            detail=f"Marks cannot exceed total marks ({a.total_marks})"
        )

    sub.marks_awarded = data.marks_awarded
    sub.feedback = data.feedback
    sub.status = "graded"
    sub.graded_at = datetime.utcnow()
    db.commit(); db.refresh(sub)
    log_activity("assignment", f"Submission graded: {data.marks_awarded}/{a.total_marks if a else '?'}")
    return _fmt_submission(sub)


# ============================================================
# FEE MANAGEMENT
# ============================================================

class FeeRecordCreate(BaseModel):
    student_email: str
    title: str
    description: Optional[str] = ""
    amount: float
    due_date: str
    fee_type: Optional[str] = "Tuition"
    academic_year: Optional[str] = ""

class FeeRecordUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    due_date: Optional[str] = None
    fee_type: Optional[str] = None
    academic_year: Optional[str] = None

class FeePaymentCreate(BaseModel):
    amount_paid: float
    payment_date: str
    payment_mode: Optional[str] = "Online"
    transaction_id: Optional[str] = None
    remarks: Optional[str] = None


def _fmt_fee(f: M.FeeRecord) -> dict:
    """Serialize fee record with payment summary."""
    total_paid = sum(p.amount_paid for p in f.payments)
    balance    = round(f.amount - total_paid, 2)
    status     = (
        "Paid"         if balance <= 0 else
        "Partial"      if total_paid > 0 else
        "Overdue"      if f.due_date < datetime.now().strftime("%Y-%m-%d") else
        "Pending"
    )
    return {
        "id":            f.id,
        "student_id":    f.student_id,
        "student_name":  f.student.name  if f.student  else f.student_id,
        "student_email": f.student.email if f.student  else "",
        "title":         f.title,
        "description":   f.description or "",
        "amount":        f.amount,
        "due_date":      f.due_date,
        "fee_type":      f.fee_type or "Tuition",
        "academic_year": f.academic_year or "",
        "created_by":    f.creator.name if f.creator else f.created_by,
        "created_at":    str(f.created_at)[:10],
        "total_paid":    total_paid,
        "balance":       balance,
        "status":        status,
        "payments":      [_fmt_payment(p) for p in sorted(f.payments, key=lambda x: x.payment_date, reverse=True)],
    }


def _fmt_payment(p: M.FeePayment) -> dict:
    return {
        "id":             p.id,
        "fee_record_id":  p.fee_record_id,
        "amount_paid":    p.amount_paid,
        "payment_date":   p.payment_date,
        "payment_mode":   p.payment_mode or "Online",
        "transaction_id": p.transaction_id or "",
        "remarks":        p.remarks or "",
        "recorded_by":    p.recorder.name if p.recorder else "",
        "created_at":     str(p.created_at)[:10],
    }


# ── List fee records ──────────────────────────────────────────────────────────
@app.get("/fees")
async def get_fees(
    student_email: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Admin/Mentor: all fees. Student: pass own email to see only theirs."""
    q = db.query(M.FeeRecord)
    if student_email:
        user = db.query(M.User).filter(M.User.email == student_email).first()
        if user:
            q = q.filter(M.FeeRecord.student_id == user.id)
    fees = q.order_by(M.FeeRecord.due_date.desc()).all()
    result = [_fmt_fee(f) for f in fees]
    # Optional status filter (applied after formatting)
    if status:
        result = [f for f in result if f["status"].lower() == status.lower()]
    return result


# ── Create fee record (admin / mentor) ───────────────────────────────────────
@app.post("/fees")
async def create_fee(data: FeeRecordCreate, creator_email: str, db: Session = Depends(get_db)):
    creator = db.query(M.User).filter(M.User.email == creator_email).first()
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")

    student = db.query(M.User).filter(M.User.email == data.student_email).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if student.role != "student":
        raise HTTPException(status_code=400, detail="Fee records can only be created for students")

    fee = M.FeeRecord(
        id=str(uuid.uuid4()),
        student_id=student.id,
        title=data.title,
        description=data.description,
        amount=data.amount,
        due_date=data.due_date,
        fee_type=data.fee_type or "Tuition",
        academic_year=data.academic_year or "",
        created_by=creator.id,
    )
    db.add(fee); db.commit(); db.refresh(fee)
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee.id).first()
    log_activity("fee", f"Fee record created for {student.name}: ₹{data.amount} ({data.title})")
    return _fmt_fee(fee)


# ── Update fee record ─────────────────────────────────────────────────────────
@app.put("/fees/{fee_id}")
async def update_fee(fee_id: str, data: FeeRecordUpdate, db: Session = Depends(get_db)):
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    if not fee:
        raise HTTPException(status_code=404, detail="Fee record not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(fee, k, v)
    db.commit(); db.refresh(fee)
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    return _fmt_fee(fee)


# ── Delete fee record ─────────────────────────────────────────────────────────
@app.delete("/fees/{fee_id}")
async def delete_fee(fee_id: str, db: Session = Depends(get_db)):
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    if not fee:
        raise HTTPException(status_code=404, detail="Fee record not found")
    db.delete(fee); db.commit()
    return {"message": "Deleted successfully"}


# ── Record a payment against a fee ───────────────────────────────────────────
@app.post("/fees/{fee_id}/pay")
async def record_payment(
    fee_id: str,
    data: FeePaymentCreate,
    recorder_email: str,
    db: Session = Depends(get_db)
):
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    if not fee:
        raise HTTPException(status_code=404, detail="Fee record not found")

    # Validate amount
    total_paid = sum(p.amount_paid for p in fee.payments)
    balance    = fee.amount - total_paid
    if data.amount_paid <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be positive")
    if data.amount_paid > balance + 0.01:
        raise HTTPException(status_code=400, detail=f"Payment exceeds balance (₹{round(balance, 2)} remaining)")

    recorder = db.query(M.User).filter(M.User.email == recorder_email).first()

    payment = M.FeePayment(
        id=str(uuid.uuid4()),
        fee_record_id=fee_id,
        amount_paid=data.amount_paid,
        payment_date=data.payment_date,
        payment_mode=data.payment_mode or "Online",
        transaction_id=data.transaction_id,
        remarks=data.remarks,
        recorded_by=recorder.id if recorder else None,
    )
    db.add(payment); db.commit(); db.refresh(payment)
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    log_activity("fee", f"Payment of ₹{data.amount_paid} recorded for {fee.student.name if fee.student else fee.student_id}")
    return _fmt_fee(fee)


# ── Delete a single payment ───────────────────────────────────────────────────
@app.delete("/fees/payments/{payment_id}")
async def delete_payment(payment_id: str, db: Session = Depends(get_db)):
    payment = db.query(M.FeePayment).filter(M.FeePayment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    fee_id = payment.fee_record_id
    db.delete(payment); db.commit()
    fee = db.query(M.FeeRecord).filter(M.FeeRecord.id == fee_id).first()
    return _fmt_fee(fee) if fee else {"message": "Deleted"}


# ── Fee summary (admin dashboard) ────────────────────────────────────────────
@app.get("/fees/summary")
async def fee_summary(db: Session = Depends(get_db)):
    fees = db.query(M.FeeRecord).all()
    formatted = [_fmt_fee(f) for f in fees]
    total_due      = sum(f["amount"] for f in formatted)
    total_collected = sum(f["total_paid"] for f in formatted)
    total_pending  = sum(f["balance"] for f in formatted if f["balance"] > 0)
    return {
        "total_records":   len(formatted),
        "total_due":       round(total_due, 2),
        "total_collected": round(total_collected, 2),
        "total_pending":   round(total_pending, 2),
        "paid_count":      sum(1 for f in formatted if f["status"] == "Paid"),
        "pending_count":   sum(1 for f in formatted if f["status"] == "Pending"),
        "overdue_count":   sum(1 for f in formatted if f["status"] == "Overdue"),
        "partial_count":   sum(1 for f in formatted if f["status"] == "Partial"),
    }


# ============================================================
# TIMETABLE
# ============================================================

DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

class TimetableEntryCreate(BaseModel):
    day: str
    start_time: str          # HH:MM
    end_time: str            # HH:MM
    subject: str
    instructor: Optional[str] = ""
    room: Optional[str] = ""
    course_id: Optional[str] = None
    color: Optional[str] = "#3b82f6"

class TimetableEntryUpdate(BaseModel):
    day: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    subject: Optional[str] = None
    instructor: Optional[str] = None
    room: Optional[str] = None
    course_id: Optional[str] = None
    color: Optional[str] = None


def _fmt_entry(e: M.TimetableEntry) -> dict:
    return {
        "id":         e.id,
        "day":        e.day,
        "start_time": e.start_time,
        "end_time":   e.end_time,
        "subject":    e.subject,
        "instructor": e.instructor or "",
        "room":       e.room or "",
        "course_id":  e.course_id,
        "course_name": e.course.title if e.course else "",
        "color":      e.color or "#3b82f6",
        "created_by": e.creator.name if e.creator else "",
    }


# ── Get all entries (optionally grouped by day) ───────────────────────────────
@app.get("/timetable")
async def get_timetable(grouped: bool = True, db: Session = Depends(get_db)):
    """Return all timetable entries.
    grouped=true  → dict keyed by day name (for the weekly grid)
    grouped=false → flat list
    """
    entries = db.query(M.TimetableEntry).all()
    # Sort by day order then start_time
    entries.sort(key=lambda e: (
        DAYS_ORDER.index(e.day) if e.day in DAYS_ORDER else 99,
        e.start_time
    ))
    formatted = [_fmt_entry(e) for e in entries]

    if not grouped:
        return formatted

    # Group by day
    week: dict = {d: [] for d in DAYS_ORDER}
    for entry in formatted:
        if entry["day"] in week:
            week[entry["day"]].append(entry)
    return week


# ── Create entry ─────────────────────────────────────────────────────────────
@app.post("/timetable")
async def create_timetable_entry(
    data: TimetableEntryCreate,
    creator_email: str,
    db: Session = Depends(get_db)
):
    if data.day not in DAYS_ORDER:
        raise HTTPException(status_code=400, detail=f"Invalid day. Must be one of: {', '.join(DAYS_ORDER)}")
    if data.start_time >= data.end_time:
        raise HTTPException(status_code=400, detail="start_time must be before end_time")

    creator = db.query(M.User).filter(M.User.email == creator_email).first()

    # Conflict check: same day, overlapping time slot
    existing = db.query(M.TimetableEntry).filter(
        M.TimetableEntry.day == data.day
    ).all()
    for ex in existing:
        if not (data.end_time <= ex.start_time or data.start_time >= ex.end_time):
            raise HTTPException(
                status_code=400,
                detail=f"Time slot conflicts with '{ex.subject}' ({ex.start_time}–{ex.end_time}) on {data.day}"
            )

    entry = M.TimetableEntry(
        id=str(uuid.uuid4()),
        day=data.day,
        start_time=data.start_time,
        end_time=data.end_time,
        subject=data.subject,
        instructor=data.instructor,
        room=data.room,
        course_id=data.course_id or None,
        color=data.color or "#3b82f6",
        created_by=creator.id if creator else None,
    )
    db.add(entry); db.commit(); db.refresh(entry)
    entry = db.query(M.TimetableEntry).filter(M.TimetableEntry.id == entry.id).first()
    log_activity("timetable", f"Timetable entry added: {data.subject} on {data.day} {data.start_time}–{data.end_time}")
    return _fmt_entry(entry)


# ── Update entry ─────────────────────────────────────────────────────────────
@app.put("/timetable/{entry_id}")
async def update_timetable_entry(
    entry_id: str,
    data: TimetableEntryUpdate,
    db: Session = Depends(get_db)
):
    entry = db.query(M.TimetableEntry).filter(M.TimetableEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")

    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(entry, k, v)

    # Re-validate time order after update
    if entry.start_time >= entry.end_time:
        raise HTTPException(status_code=400, detail="start_time must be before end_time")

    db.commit(); db.refresh(entry)
    entry = db.query(M.TimetableEntry).filter(M.TimetableEntry.id == entry_id).first()
    return _fmt_entry(entry)


# ── Delete entry ─────────────────────────────────────────────────────────────
@app.delete("/timetable/{entry_id}")
async def delete_timetable_entry(entry_id: str, db: Session = Depends(get_db)):
    entry = db.query(M.TimetableEntry).filter(M.TimetableEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(entry); db.commit()
    return {"message": "Deleted successfully"}


# ── Seed demo timetable (one-shot helper) ────────────────────────────────────
@app.post("/timetable/seed-demo")
async def seed_demo_timetable(db: Session = Depends(get_db)):
    """Seed a realistic weekly timetable if none exists."""
    if db.query(M.TimetableEntry).count() > 0:
        return {"message": "Timetable already has entries, skipping seed."}

    demo_entries = [
        ("Monday",    "09:00", "10:00", "Data Structures",        "Dr. Sarah Johnson", "Lab A",  "#3b82f6"),
        ("Monday",    "10:00", "11:00", "Web Development",         "Mr. Karan Singh",  "Room 201","#10b981"),
        ("Monday",    "14:00", "15:00", "Machine Learning",        "Dr. Neha Gupta",   "Room 301","#f59e0b"),
        ("Tuesday",   "09:00", "10:00", "Database Management",     "Prof. Raj Malhotra","Room 101","#ef4444"),
        ("Tuesday",   "11:00", "12:00", "Data Structures",         "Dr. Sarah Johnson","Lab A",   "#3b82f6"),
        ("Tuesday",   "14:00", "15:30", "Cloud Computing",         "Mr. Vivek Sharma", "Room 401","#06b6d4"),
        ("Wednesday", "09:00", "10:00", "Web Development",         "Mr. Karan Singh",  "Lab B",   "#10b981"),
        ("Wednesday", "10:00", "11:00", "Machine Learning",        "Dr. Neha Gupta",   "Room 301","#f59e0b"),
        ("Wednesday", "13:00", "14:00", "Introduction to Python",  "Dr. Amit Verma",   "Lab C",   "#8b5cf6"),
        ("Thursday",  "09:00", "10:30", "Database Management",     "Prof. Raj Malhotra","Lab D",  "#ef4444"),
        ("Thursday",  "11:00", "12:00", "Cloud Computing",         "Mr. Vivek Sharma", "Room 401","#06b6d4"),
        ("Thursday",  "14:00", "15:00", "Introduction to Python",  "Dr. Amit Verma",   "Lab C",   "#8b5cf6"),
        ("Friday",    "09:00", "10:00", "Data Structures",         "Dr. Sarah Johnson","Lab A",   "#3b82f6"),
        ("Friday",    "10:00", "11:00", "Web Development",         "Mr. Karan Singh",  "Room 201","#10b981"),
        ("Friday",    "13:00", "14:00", "Machine Learning",        "Dr. Neha Gupta",   "Room 301","#f59e0b"),
        ("Saturday",  "10:00", "12:00", "Project Workshop",        "All Faculty",       "Hall 1", "#6366f1"),
    ]

    creator = db.query(M.User).filter(M.User.role == "admin").first()
    for day, st, et, subj, inst, room, color in demo_entries:
        db.add(M.TimetableEntry(
            id=str(uuid.uuid4()),
            day=day, start_time=st, end_time=et,
            subject=subj, instructor=inst, room=room,
            color=color,
            created_by=creator.id if creator else None,
        ))
    db.commit()
    return {"message": f"Seeded {len(demo_entries)} timetable entries."}


# ============================================================
# ANALYTICS  (admin / mentor dashboard)
# ============================================================

@app.get("/analytics")
async def get_analytics(db: Session = Depends(get_db)):
    """Return all aggregated stats needed by the analytics dashboard."""

    # ── Users ──────────────────────────────────────────────────
    all_users   = db.query(M.User).all()
    total_users = len(all_users)
    role_counts = {}
    for u in all_users:
        role_counts[u.role] = role_counts.get(u.role, 0) + 1

    # ── Courses & Enrollments ──────────────────────────────────
    courses     = db.query(M.Course).all()
    enrollments = db.query(M.Enrollment).all()
    total_courses     = len(courses)
    total_enrollments = len(enrollments)

    # Enrollments per course (top 6)
    course_enrollment = []
    for c in courses:
        cnt = sum(1 for e in enrollments if e.course_id == c.id)
        avg_progress = 0
        ce = [e for e in enrollments if e.course_id == c.id]
        if ce:
            avg_progress = round(sum(e.progress for e in ce) / len(ce), 1)
        course_enrollment.append({
            "name": c.title[:22] + ("…" if len(c.title) > 22 else ""),
            "enrollments": cnt,
            "avg_progress": avg_progress,
        })
    course_enrollment.sort(key=lambda x: x["enrollments"], reverse=True)

    # ── Placements & Applications ──────────────────────────────
    placements   = db.query(M.Placement).all()
    applications = db.query(M.Application).all()
    total_placements   = len(placements)
    total_applications = len(applications)

    # Applications by status
    app_status_counts = {}
    for a in applications:
        s = (a.status or "Pending").capitalize()
        app_status_counts[s] = app_status_counts.get(s, 0) + 1

    app_status_data = [{"name": k, "value": v} for k, v in app_status_counts.items()]

    # Applications per placement (top 5)
    app_per_placement = []
    for p in placements:
        cnt = sum(1 for a in applications if a.placement_id == p.id)
        app_per_placement.append({"name": p.company_name[:18] + ("…" if len(p.company_name) > 18 else ""), "applications": cnt})
    app_per_placement.sort(key=lambda x: x["applications"], reverse=True)
    app_per_placement = app_per_placement[:6]

    # ── Assignments & Submissions ──────────────────────────────
    assignments  = db.query(M.Assignment).all()
    submissions  = db.query(M.AssignmentSubmission).all()
    total_assignments  = len(assignments)
    total_submissions  = len(submissions)
    graded_submissions = sum(1 for s in submissions if s.status == "graded")

    # Average grade across all graded submissions (per assignment)
    assignment_grades = []
    for a in assignments:
        subs = [s for s in submissions if s.assignment_id == a.id and s.status == "graded" and s.marks_awarded is not None]
        if subs:
            avg = round(sum(s.marks_awarded for s in subs) / len(subs), 1)
            pct = round(avg / a.total_marks * 100, 1) if a.total_marks else 0
        else:
            avg = 0; pct = 0
        assignment_grades.append({
            "name": a.title[:20] + ("…" if len(a.title) > 20 else ""),
            "avg_marks": avg,
            "total_marks": a.total_marks,
            "avg_pct": pct,
            "submissions": len([s for s in submissions if s.assignment_id == a.id]),
        })

    # ── Attendance ─────────────────────────────────────────────
    att_records = db.query(M.AttendanceRecord).all()
    att_status_counts = {"Present": 0, "Absent": 0, "Late": 0, "Excused": 0}
    for r in att_records:
        if r.status in att_status_counts:
            att_status_counts[r.status] += 1

    att_pie = [{"name": k, "value": v} for k, v in att_status_counts.items() if v > 0]

    # Attendance per course/subject
    att_by_subject = {}
    for r in att_records:
        subj = r.course or "Unknown"
        if subj not in att_by_subject:
            att_by_subject[subj] = {"present": 0, "absent": 0, "late": 0, "total": 0}
        att_by_subject[subj]["total"] += 1
        if r.status == "Present":  att_by_subject[subj]["present"] += 1
        elif r.status == "Absent": att_by_subject[subj]["absent"]  += 1
        elif r.status == "Late":   att_by_subject[subj]["late"]    += 1

    att_by_subject_list = [
        {
            "subject": k[:18],
            "present": v["present"],
            "absent":  v["absent"],
            "late":    v["late"],
            "rate":    round((v["present"] + 0.5 * v["late"]) / v["total"] * 100, 1) if v["total"] else 0,
        }
        for k, v in att_by_subject.items()
    ]

    # ── Performance ────────────────────────────────────────────
    perf_records = db.query(M.StudentPerformanceRecord).all()
    # Average marks per subject across all students
    subj_map = {}
    for r in perf_records:
        if r.subject not in subj_map:
            subj_map[r.subject] = []
        subj_map[r.subject].append(r.marks / r.total_marks * 100 if r.total_marks else 0)

    perf_by_subject = [
        {"subject": k[:18], "avg_score": round(sum(v) / len(v), 1)}
        for k, v in subj_map.items()
    ]

    # ── Fees ───────────────────────────────────────────────────
    fee_records  = db.query(M.FeeRecord).all()
    fee_payments = db.query(M.FeePayment).all()
    total_fees_due       = round(sum(f.amount for f in fee_records), 2)
    total_fees_collected = round(sum(p.amount_paid for p in fee_payments), 2)
    total_fees_pending   = round(total_fees_due - total_fees_collected, 2)

    # Fee collection by type
    fee_by_type = {}
    for f in fee_records:
        t = f.fee_type or "Other"
        if t not in fee_by_type:
            fee_by_type[t] = {"due": 0, "collected": 0}
        fee_by_type[t]["due"] += f.amount
        paid = sum(p.amount_paid for p in fee_payments if p.fee_record_id == f.id)
        fee_by_type[t]["collected"] += paid

    fee_type_data = [
        {"name": k, "due": round(v["due"], 0), "collected": round(v["collected"], 0)}
        for k, v in fee_by_type.items()
    ]

    # ── Notices ────────────────────────────────────────────────
    notices = db.query(M.Notice).all()
    notice_by_category = {}
    for n in notices:
        c = n.category or "General"
        notice_by_category[c] = notice_by_category.get(c, 0) + 1
    notice_pie = [{"name": k, "value": v} for k, v in notice_by_category.items()]

    # ── Messages ───────────────────────────────────────────────
    messages = db.query(M.Message).all()
    unread   = sum(1 for m in messages if not m.read)

    # ── Return everything ──────────────────────────────────────
    return {
        # KPI cards
        "kpis": {
            "total_users":        total_users,
            "total_students":     role_counts.get("student", 0),
            "total_mentors":      role_counts.get("mentor", 0),
            "total_courses":      total_courses,
            "total_enrollments":  total_enrollments,
            "total_placements":   total_placements,
            "total_applications": total_applications,
            "total_assignments":  total_assignments,
            "total_submissions":  total_submissions,
            "graded_submissions": graded_submissions,
            "total_fees_due":     total_fees_due,
            "total_fees_collected": total_fees_collected,
            "total_fees_pending": total_fees_pending,
            "total_notices":      len(notices),
            "unread_messages":    unread,
        },
        # Charts data
        "course_enrollment":   course_enrollment,
        "app_status_data":     app_status_data,
        "app_per_placement":   app_per_placement,
        "assignment_grades":   assignment_grades,
        "att_pie":             att_pie,
        "att_by_subject":      att_by_subject_list,
        "perf_by_subject":     perf_by_subject,
        "fee_type_data":       fee_type_data,
        "notice_pie":          notice_pie,
        "role_distribution":   [{"name": k.capitalize(), "value": v} for k, v in role_counts.items()],
    }


# ============================================================
# PROFILE
# ============================================================

class ProfileUpdate(BaseModel):
    name:       Optional[str] = None
    department: Optional[str] = None
    phone:      Optional[str] = None
    bio:        Optional[str] = None
    linkedin:   Optional[str] = None
    github:     Optional[str] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password:     str


def _fmt_profile(u: M.User) -> dict:
    return {
        "id":          u.id,
        "name":        u.name,
        "email":       u.email,
        "role":        u.role,
        "department":  u.department  or "",
        "phone":       u.phone       or "",
        "bio":         u.bio         or "",
        "linkedin":    u.linkedin    or "",
        "github":      u.github      or "",
        "profile_picture": u.profile_picture or "",
        "created_at":  str(u.created_at)[:10] if u.created_at else "",
    }


@app.get("/profile/{user_id}")
async def get_profile(user_id: str, db: Session = Depends(get_db)):
    u = db.query(M.User).filter(M.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    return _fmt_profile(u)


@app.put("/profile/{user_id}")
async def update_profile(user_id: str, data: ProfileUpdate, db: Session = Depends(get_db)):
    u = db.query(M.User).filter(M.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(u, k, v)
    db.commit(); db.refresh(u)
    log_activity("user", f"Profile updated: {u.name}")
    return _fmt_profile(u)


@app.put("/profile/{user_id}/change-password")
async def change_password(user_id: str, data: PasswordChange, db: Session = Depends(get_db)):
    u = db.query(M.User).filter(M.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if not verify_password(data.current_password, u.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    if data.current_password == data.new_password:
        raise HTTPException(status_code=400, detail="New password must be different from current password")
    u.password_hash = hash_password(data.new_password)
    db.commit()
    log_activity("user", f"Password changed: {u.name}")
    return {"message": "Password changed successfully"}


# ============================================================
# NOTICE FILE UPLOAD
# ============================================================

NOTICE_UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "notices")
os.makedirs(NOTICE_UPLOAD_DIR, exist_ok=True)

@app.post("/upload/notice")
async def upload_notice_file(file: UploadFile = File(...)):
    """Upload a file attachment for a notice (PDF, image, doc — max 10MB)."""
    ALLOWED_TYPES = {
        "application/pdf",
        "image/jpeg", "image/png", "image/gif", "image/webp",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    MAX_SIZE = 10 * 1024 * 1024  # 10 MB

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Allowed: PDF, images (JPG/PNG/GIF/WebP), Word documents."
        )

    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File size must be under 10 MB.")

    ext         = os.path.splitext(file.filename or "file")[1].lower() or ".bin"
    unique_name = f"{uuid.uuid4()}{ext}"
    file_path   = os.path.join(NOTICE_UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    return {
        "filename":      unique_name,
        "original_name": file.filename,
        "url":           f"/uploads/notices/{unique_name}",
        "size_kb":       round(len(contents) / 1024, 1),
        "content_type":  file.content_type,
    }
