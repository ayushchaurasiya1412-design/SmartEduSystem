"""
Database initialization script
Creates tables and seeds demo data
"""
from database import engine, Base, SessionLocal
from models import User, Notice, Course, Enrollment, Placement, Application, AttendanceRecord, StudentPerformanceRecord, Message, UserPreferences
from auth import hash_password
import uuid
from datetime import datetime

def init_database():
    """Create all tables and seed demo data"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Check if demo users already exist
        existing_admin = db.query(User).filter(User.email == "admin@smartedu.com").first()
        if existing_admin:
            print("Database already initialized with demo data.")
            return
        
        print("Seeding demo data...")
        
        # ===== DEMO USERS =====
        demo_users = [
            User(
                id="admin-001",
                name="Admin User",
                email="admin@smartedu.com",
                password_hash=hash_password("Admin@12345"),
                role="admin",
                department="Administration"
            ),
            User(
                id="mentor-001",
                name="Dr. Sarah Johnson",
                email="mentor@smartedu.com",
                password_hash=hash_password("Mentor@12345"),
                role="mentor",
                department="Computer Science"
            ),
            User(
                id="student-001",
                name="John Doe",
                email="student@smartedu.com",
                password_hash=hash_password("Student@12345"),
                role="student",
                department="Computer Science"
            ),
            User(
                id="student-002",
                name="Alice Smith",
                email="alice@smartedu.com",
                password_hash=hash_password("Student@12345"),
                role="student",
                department="Computer Science"
            ),
            User(
                id="student-003",
                name="Bob Wilson",
                email="bob@smartedu.com",
                password_hash=hash_password("Student@12345"),
                role="student",
                department="Computer Science"
            ),
        ]
        
        for user in demo_users:
            db.add(user)
        
        # ===== NOTICES =====
        notices = [
            Notice(
                id="notice-001",
                title="Mid-Term Exam Schedule Released",
                description="Mid-term examinations will be conducted from March 15-20, 2024. Check the academic portal for detailed timetable.",
                date="2024-03-01",
                category="Exam"
            ),
            Notice(
                id="notice-002",
                title="Campus Placement Drive - Tech Corp",
                description="Tech Corp will be visiting campus on March 25 for recruitment. Eligible students should register by March 15.",
                date="2024-03-05",
                category="Placement"
            ),
            Notice(
                id="notice-003",
                title="Annual Tech Fest 2024",
                description="Join us for the biggest tech festival of the year! Registrations open now.",
                date="2024-03-10",
                category="Event"
            ),
            Notice(
                id="notice-004",
                title="Library Hours Extended",
                description="Library will remain open until 10 PM during exam week.",
                date="2024-03-12",
                category="General"
            ),
        ]
        
        for notice in notices:
            db.add(notice)
        
        # ===== COURSES =====
        courses = [
            Course(
                id="course-001",
                title="Data Structures & Algorithms",
                instructor="Dr. Sarah Johnson",
                start_date="2024-01-15",
                end_date="2024-05-15",
                description="Comprehensive course covering fundamental data structures and algorithmic techniques."
            ),
            Course(
                id="course-002",
                title="Web Development Bootcamp",
                instructor="Prof. Michael Chen",
                start_date="2024-02-01",
                end_date="2024-06-01",
                description="Full-stack web development with React, Node.js, and databases."
            ),
            Course(
                id="course-003",
                title="Machine Learning Fundamentals",
                instructor="Dr. Emily Rodriguez",
                start_date="2024-01-20",
                end_date="2024-05-20",
                description="Introduction to machine learning concepts, algorithms, and practical applications."
            ),
        ]
        
        for course in courses:
            db.add(course)
        
        # ===== ENROLLMENTS =====
        enrollments = [
            Enrollment(id="enroll-001", user_id="student-001", course_id="course-001", progress=75),
            Enrollment(id="enroll-002", user_id="student-001", course_id="course-002", progress=60),
            Enrollment(id="enroll-003", user_id="student-002", course_id="course-001", progress=85),
            Enrollment(id="enroll-004", user_id="student-002", course_id="course-003", progress=70),
            Enrollment(id="enroll-005", user_id="student-003", course_id="course-002", progress=90),
        ]
        
        for enrollment in enrollments:
            db.add(enrollment)
        
        # ===== PLACEMENTS =====
        placements = [
            Placement(
                id="placement-001",
                company_name="Tech Innovators Inc.",
                role="Software Engineer",
                location="San Francisco, CA",
                salary="$95,000 - $120,000",
                deadline="2024-04-15",
                description="Join our dynamic team working on cutting-edge cloud solutions."
            ),
            Placement(
                id="placement-002",
                company_name="Data Systems Corp",
                role="Data Analyst",
                location="New York, NY",
                salary="$75,000 - $95,000",
                deadline="2024-04-20",
                description="Seeking talented analysts to drive business insights through data."
            ),
            Placement(
                id="placement-003",
                company_name="AI Solutions Ltd",
                role="ML Engineer",
                location="Boston, MA",
                salary="$110,000 - $140,000",
                deadline="2024-04-25",
                description="Work on state-of-the-art machine learning models and AI applications."
            ),
        ]
        
        for placement in placements:
            db.add(placement)
        
        # ===== PERFORMANCE RECORDS =====
        performance_records = [
            StudentPerformanceRecord(
                id="perf-001",
                user_id="student-001",
                subject="Data Structures",
                marks=85.0,
                total_marks=100.0,
                exam_type="Mid-Term",
                exam_date="2024-03-15"
            ),
            StudentPerformanceRecord(
                id="perf-002",
                user_id="student-001",
                subject="Web Development",
                marks=78.0,
                total_marks=100.0,
                exam_type="Mid-Term",
                exam_date="2024-03-16"
            ),
            StudentPerformanceRecord(
                id="perf-003",
                user_id="student-002",
                subject="Data Structures",
                marks=92.0,
                total_marks=100.0,
                exam_type="Mid-Term",
                exam_date="2024-03-15"
            ),
        ]
        
        for record in performance_records:
            db.add(record)
        
        # ===== ATTENDANCE RECORDS =====
        attendance_records = [
            AttendanceRecord(
                id="attend-001",
                user_id="student-001",
                date="2024-03-01",
                status="Present",
                course="Data Structures",
                marked_by="mentor-001"
            ),
            AttendanceRecord(
                id="attend-002",
                user_id="student-001",
                date="2024-03-02",
                status="Present",
                course="Data Structures",
                marked_by="mentor-001"
            ),
            AttendanceRecord(
                id="attend-003",
                user_id="student-002",
                date="2024-03-01",
                status="Late",
                course="Data Structures",
                marked_by="mentor-001"
            ),
        ]
        
        for record in attendance_records:
            db.add(record)
        
        # ===== MESSAGES =====
        messages = [
            Message(
                id="msg-001",
                sender_id="admin-001",
                recipient_id="student-001",
                subject="Welcome to SmartEdu",
                body="Welcome to the SmartEdu platform! We're excited to have you here.",
                timestamp=datetime.utcnow().isoformat(),
                read=False
            ),
            Message(
                id="msg-002",
                sender_id="mentor-001",
                recipient_id="student-001",
                subject="Assignment Due Reminder",
                body="Your Data Structures assignment is due next week. Please submit on time.",
                timestamp=datetime.utcnow().isoformat(),
                read=False
            ),
        ]
        
        for message in messages:
            db.add(message)
        
        # ===== USER PREFERENCES =====
        for user in demo_users:
            pref = UserPreferences(
                id=f"pref-{user.id}",
                user_id=user.id,
                email_notifications=True,
                push_notifications=True,
                sms_notifications=False,
                theme="light",
                language="en"
            )
            db.add(pref)
        
        db.commit()
        print("✅ Database initialized successfully!")
        print("\n📊 Demo Accounts:")
        print("   Admin:   admin@smartedu.com / Admin@12345")
        print("   Mentor:  mentor@smartedu.com / Mentor@12345")
        print("   Student: student@smartedu.com / Student@12345")
        
    except Exception as e:
        print(f"❌ Error initializing database: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    init_database()
