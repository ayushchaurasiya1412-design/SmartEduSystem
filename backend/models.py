"""
SQLAlchemy Database Models
"""
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)  # Hashed password
    role = Column(String, nullable=False)  # admin, mentor, student
    department = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    linkedin = Column(String, nullable=True)
    github = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    enrollments = relationship("Enrollment", back_populates="user")
    applications = relationship("Application", back_populates="user")
    attendance_records = relationship("AttendanceRecord", back_populates="user")
    performance_records = relationship("StudentPerformanceRecord", back_populates="user")
    sent_messages = relationship("Message", foreign_keys="Message.sender_id", back_populates="sender")
    received_messages = relationship("Message", foreign_keys="Message.recipient_id", back_populates="recipient")
    preferences = relationship("UserPreferences", back_populates="user", uselist=False)


class Notice(Base):
    __tablename__ = "notices"
    
    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    file_url = Column(String, nullable=True)
    date = Column(String, nullable=False)
    category = Column(String, default="General")
    created_at = Column(DateTime, default=datetime.utcnow)


class Course(Base):
    __tablename__ = "courses"
    
    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    instructor = Column(String, nullable=False)
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    duration = Column(String, nullable=True, default="8 weeks")
    level = Column(String, nullable=True, default="Beginner")
    category = Column(String, nullable=True, default="General")
    thumbnail_color = Column(String, nullable=True, default="#3b82f6")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    enrollments = relationship("Enrollment", back_populates="course")


class Enrollment(Base):
    __tablename__ = "enrollments"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    course_id = Column(String, ForeignKey("courses.id"), nullable=False)
    progress = Column(Integer, default=0)  # 0-100
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="enrollments")
    course = relationship("Course", back_populates="enrollments")


class Placement(Base):
    __tablename__ = "placements"
    
    id = Column(String, primary_key=True, index=True)
    company_name = Column(String, nullable=False)
    role = Column(String, nullable=False)
    location = Column(String, nullable=False)
    salary = Column(String, nullable=False)
    deadline = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    applications = relationship("Application", back_populates="placement")


class Application(Base):
    __tablename__ = "applications"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    placement_id = Column(String, ForeignKey("placements.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    cover_letter = Column(Text, nullable=False)
    resume_url = Column(String, nullable=False)
    status = Column(String, default="pending")  # pending, reviewed, shortlisted, rejected
    applied_date = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="applications")
    placement = relationship("Placement", back_populates="applications")


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    date = Column(String, nullable=False)
    status = Column(String, nullable=False)  # Present, Absent, Late, Excused
    course = Column(String, nullable=True)
    marked_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="attendance_records")


class StudentPerformanceRecord(Base):
    __tablename__ = "performance_records"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    subject = Column(String, nullable=False)
    marks = Column(Float, nullable=False)
    total_marks = Column(Float, nullable=False)
    exam_type = Column(String, nullable=False)  # Mid-Term, Final, Quiz, Assignment
    exam_date = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="performance_records")


class Message(Base):
    __tablename__ = "messages"
    
    id = Column(String, primary_key=True, index=True)
    sender_id = Column(String, ForeignKey("users.id"), nullable=False)
    recipient_id = Column(String, ForeignKey("users.id"), nullable=False)
    subject = Column(String, nullable=False)
    body = Column(Text, nullable=False)
    timestamp = Column(String, nullable=False)
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_messages")
    recipient = relationship("User", foreign_keys=[recipient_id], back_populates="received_messages")


class UserPreferences(Base):
    __tablename__ = "user_preferences"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), unique=True, nullable=False)
    email_notifications = Column(Boolean, default=True)
    push_notifications = Column(Boolean, default=True)
    sms_notifications = Column(Boolean, default=False)
    theme = Column(String, default="light")  # light, dark, system
    language = Column(String, default="en")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="preferences")


class Assignment(Base):
    __tablename__ = "assignments"

    id          = Column(String, primary_key=True, index=True)
    title       = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    course      = Column(String, nullable=True)          # free-text course/subject name
    due_date    = Column(String, nullable=False)          # YYYY-MM-DD
    total_marks = Column(Float, default=100.0)
    created_by  = Column(String, ForeignKey("users.id"), nullable=False)
    created_at  = Column(DateTime, default=datetime.utcnow)

    # Relationships
    creator     = relationship("User", foreign_keys=[created_by])
    submissions = relationship("AssignmentSubmission", back_populates="assignment",
                               cascade="all, delete-orphan")


class AssignmentSubmission(Base):
    __tablename__ = "assignment_submissions"

    id            = Column(String, primary_key=True, index=True)
    assignment_id = Column(String, ForeignKey("assignments.id"), nullable=False)
    student_id    = Column(String, ForeignKey("users.id"),       nullable=False)
    file_url      = Column(String, nullable=True)
    notes         = Column(Text, nullable=True)
    status        = Column(String, default="submitted")   # submitted | graded | late
    marks_awarded = Column(Float, nullable=True)
    feedback      = Column(Text, nullable=True)
    submitted_at  = Column(DateTime, default=datetime.utcnow)
    graded_at     = Column(DateTime, nullable=True)

    # Relationships
    assignment = relationship("Assignment", back_populates="submissions")
    student    = relationship("User", foreign_keys=[student_id])


class FeeRecord(Base):
    __tablename__ = "fee_records"

    id          = Column(String, primary_key=True, index=True)
    student_id  = Column(String, ForeignKey("users.id"), nullable=False)
    title       = Column(String, nullable=False)        # e.g. "Semester 1 Tuition Fee"
    description = Column(Text, nullable=True)
    amount      = Column(Float, nullable=False)          # total amount due
    due_date    = Column(String, nullable=False)          # YYYY-MM-DD
    fee_type    = Column(String, default="Tuition")       # Tuition | Hostel | Library | Exam | Other
    academic_year = Column(String, nullable=True)         # e.g. "2026-27"
    created_by  = Column(String, ForeignKey("users.id"), nullable=False)
    created_at  = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student     = relationship("User", foreign_keys=[student_id])
    creator     = relationship("User", foreign_keys=[created_by])
    payments    = relationship("FeePayment", back_populates="fee_record",
                               cascade="all, delete-orphan")


class FeePayment(Base):
    __tablename__ = "fee_payments"

    id            = Column(String, primary_key=True, index=True)
    fee_record_id = Column(String, ForeignKey("fee_records.id"), nullable=False)
    amount_paid   = Column(Float, nullable=False)
    payment_date  = Column(String, nullable=False)        # YYYY-MM-DD
    payment_mode  = Column(String, default="Online")      # Online | Cash | Cheque | DD
    transaction_id = Column(String, nullable=True)
    remarks       = Column(Text, nullable=True)
    recorded_by   = Column(String, ForeignKey("users.id"), nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)

    # Relationships
    fee_record  = relationship("FeeRecord", back_populates="payments")
    recorder    = relationship("User", foreign_keys=[recorded_by])


class TimetableEntry(Base):
    __tablename__ = "timetable_entries"

    id          = Column(String, primary_key=True, index=True)
    day         = Column(String, nullable=False)      # Monday–Sunday
    start_time  = Column(String, nullable=False)      # HH:MM  (24-hr)
    end_time    = Column(String, nullable=False)      # HH:MM
    subject     = Column(String, nullable=False)
    instructor  = Column(String, nullable=True)
    room        = Column(String, nullable=True)
    course_id   = Column(String, ForeignKey("courses.id"), nullable=True)
    color       = Column(String, default="#3b82f6")   # hex for card color
    created_by  = Column(String, ForeignKey("users.id"), nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)

    # Relationships
    course      = relationship("Course", foreign_keys=[course_id])
    creator     = relationship("User", foreign_keys=[created_by])
