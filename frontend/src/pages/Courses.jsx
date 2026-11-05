import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BookOpen, Plus, Edit2, Trash2, X, Users, Clock,
  Search, CheckCircle, Play, BarChart2, Filter
} from 'lucide-react';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const LEVEL_COLORS = {
  Beginner: 'bg-green-100 text-green-700',
  Intermediate: 'bg-amber-100 text-amber-700',
  Advanced: 'bg-red-100 text-red-700',
};

const Courses = () => {
  const { user, role } = useOutletContext();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [current, setCurrent] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', instructor: '', duration: '', level: 'Beginner', category: '', thumbnail_color: '#3b82f6' });
  const [enrollingId, setEnrollingId] = useState(null);
  const [progressUpdating, setProgressUpdating] = useState(null); // enrollmentId being saved
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [coursesRes, enrollRes] = await Promise.all([
        api.get(`/courses`),
        api.get(`/courses/enrollments?student_email=${user.email}`),
      ]);
      setCourses(coursesRes.data);
      setEnrollments(enrollRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await api.post(`/courses/${courseId}/enroll?student_email=${user.email}`);
      await fetchAll();
      showToast('Successfully enrolled in the course!');
    } catch (e) {
      const msg = e.response?.data?.detail;
      showToast(typeof msg === 'string' ? msg : 'Enrollment failed.', 'error');
    } finally {
      setEnrollingId(null);
    }
  };

  const isEnrolled = (courseId) => enrollments.some((e) => e.course_id === courseId);
  const getEnrollment = (courseId) => enrollments.find((e) => e.course_id === courseId);

  const handleProgressUpdate = async (enrollmentId, newProgress) => {
    // Optimistic UI update
    setEnrollments(prev =>
      prev.map(e => e.id === enrollmentId ? { ...e, progress: newProgress } : e)
    );
  };

  const handleProgressSave = async (enrollmentId, progress) => {
    setProgressUpdating(enrollmentId);
    try {
      await api.put(`/courses/enrollments/${enrollmentId}/progress?progress=${progress}`);
      showToast('Progress updated!');
    } catch (e) {
      console.error(e);
      showToast('Failed to save progress.', 'error');
    } finally {
      setProgressUpdating(null);
    }
  };

  const handleOpenModal = (course = null) => {
    if (course) {
      setCurrent(course);
      setForm({ title: course.title, description: course.description, instructor: course.instructor, duration: course.duration, level: course.level, category: course.category, thumbnail_color: course.thumbnail_color || '#3b82f6' });
    } else {
      setCurrent(null);
      setForm({ title: '', description: '', instructor: '', duration: '', level: 'Beginner', category: '', thumbnail_color: '#3b82f6' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (current) await api.put(`/courses/${current.id}`, form);
      else await api.post(`/courses`, form);
      await fetchAll();
      setIsModalOpen(false);
      showToast(current ? 'Course updated!' : 'Course created!');
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      await fetchAll();
      showToast('Course deleted.');
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = courses.filter((c) => {
    const matchSearch = c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.instructor.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase());
    const matchLevel = levelFilter === 'All' || c.level === levelFilter;
    return matchSearch && matchLevel;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeIn>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Courses</h1>
          <p className="text-gray-500 mt-1">
            {role === 'student'
              ? `Enrolled in ${enrollments.length} of ${courses.length} courses`
              : `${courses.length} courses available`}
          </p>
        </div>
        {role === 'admin' && (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition shadow-sm shadow-primary-500/30 font-medium text-sm"
          >
            <Plus size={18} /> Add Course
          </button>
        )}
      </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={80}>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses, instructors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
          />
        </div>
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 overflow-hidden">
          <Filter size={14} className="text-gray-400 flex-shrink-0" />
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${levelFilter === lvl ? 'bg-primary-600 text-white' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Enrolled progress strip (student) */}
      {role === 'student' && enrollments.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h3 className="text-sm font-bold text-gray-700 mb-3">My Enrolled Courses</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {enrollments.map((enroll) => {
              const course = courses.find((c) => c.id === enroll.course_id);
              if (!course) return null;
              return (
                <div key={enroll.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                    style={{ backgroundColor: course.thumbnail_color }}
                  >
                    <BookOpen size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{course.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-primary-500 rounded-full" style={{ width: `${enroll.progress}%` }} />
                      </div>
                      <span className="text-[10px] text-gray-500 font-medium">{enroll.progress}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Courses Grid */}
      </FadeIn>
      <FadeIn delay={140}>
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <BookOpen size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-700">No courses found</h3>
          <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((course) => {
            const enrolled = isEnrolled(course.id);
            const enrollment = getEnrollment(course.id);
            return (
              <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group flex flex-col">
                {/* Color header */}
                <div
                  className="h-2 w-full"
                  style={{ backgroundColor: course.thumbnail_color }}
                />
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md flex-shrink-0"
                      style={{ backgroundColor: course.thumbnail_color }}
                    >
                      <BookOpen size={22} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${LEVEL_COLORS[course.level] || 'bg-gray-100 text-gray-600'}`}>
                        {course.level}
                      </span>
                      {role === 'admin' && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleOpenModal(course)} className="p-1 text-gray-400 hover:text-primary-600 rounded">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => handleDelete(course.id)} className="p-1 text-gray-400 hover:text-red-500 rounded">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="font-bold text-gray-900 mb-1 leading-tight">{course.title}</h3>
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2 flex-1">{course.description}</p>

                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Users size={12} className="text-gray-400" />
                      <span>{course.instructor}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock size={12} className="text-gray-400" />
                      <span>{course.duration}</span>
                      <span className="text-gray-300">•</span>
                      <span className="font-medium text-gray-600">{course.category}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <BarChart2 size={12} className="text-gray-400" />
                      <span>{course.enrolled_count} students enrolled</span>
                    </div>
                  </div>

                  {/* Enrollment progress slider */}
                  {enrolled && enrollment && (
                    <div className="mb-3 space-y-2">
                      <div className="flex justify-between items-center text-xs text-gray-500">
                        <span className="font-medium text-gray-600">Your Progress</span>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-sm ${enrollment.progress === 100 ? 'text-green-600' : 'text-primary-600'}`}>
                            {enrollment.progress}%
                          </span>
                          {enrollment.progress === 100 && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">
                              <CheckCircle size={10} /> Done
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Progress bar visual */}
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${enrollment.progress === 100 ? 'bg-green-500' : 'bg-primary-500'}`}
                          style={{ width: `${enrollment.progress}%` }}
                        />
                      </div>
                      {/* Slider */}
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={enrollment.progress}
                        onChange={(e) => handleProgressUpdate(enrollment.id, Number(e.target.value))}
                        onMouseUp={(e) => handleProgressSave(enrollment.id, Number(e.target.value))}
                        onTouchEnd={(e) => handleProgressSave(enrollment.id, Number(e.target.value))}
                        className="w-full h-1.5 accent-primary-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-gray-300 font-medium">
                        <span>0%</span>
                        <span className="text-gray-400">Drag to update</span>
                        <span>100%</span>
                      </div>
                      {progressUpdating === enrollment.id && (
                        <p className="text-[10px] text-primary-500 font-medium flex items-center gap-1">
                          <span className="animate-spin inline-block w-2.5 h-2.5 border border-primary-400 border-b-transparent rounded-full" />
                          Saving...
                        </p>
                      )}
                    </div>
                  )}

                  {/* Action button */}
                  {role === 'student' && (
                    <button
                      onClick={() => !enrolled && handleEnroll(course.id)}
                      disabled={enrolled || enrollingId === course.id}
                      className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                        enrolled
                          ? 'bg-green-50 text-green-600 border border-green-100 cursor-default'
                          : enrollingId === course.id
                          ? 'bg-primary-400 text-white cursor-wait'
                          : 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-500/30'
                      }`}
                    >
                      {enrolled ? (
                        <><CheckCircle size={15} /> Enrolled</>
                      ) : enrollingId === course.id ? (
                        <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Enrolling...</>
                      ) : (
                        <><Play size={15} /> Enroll Now</>
                      )}
                    </button>
                  )}
                  {role === 'mentor' && (
                    <div className="mt-auto pt-3 border-t border-gray-50 text-xs text-gray-400 flex items-center gap-1">
                      <Users size={12} /> {course.enrolled_count} students
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </FadeIn>

      {/* Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <BookOpen size={18} className="text-primary-600" />
                {current ? 'Edit Course' : 'Add New Course'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition p-1 rounded-full hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course Title</label>
                <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm" placeholder="e.g. Introduction to Python" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm resize-none" placeholder="Course overview..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Instructor</label>
                  <input type="text" required value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm" placeholder="Dr. Name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                  <input type="text" required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm" placeholder="e.g. 8 weeks" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
                  <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm bg-white">
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input type="text" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm" placeholder="e.g. Programming" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Theme Color</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={form.thumbnail_color} onChange={(e) => setForm({ ...form, thumbnail_color: e.target.value })}
                    className="h-10 w-16 rounded-lg border border-gray-200 cursor-pointer" />
                  <span className="text-xs text-gray-400">{form.thumbnail_color}</span>
                </div>
              </div>
              <div className="pt-3 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm">Cancel</button>
                <button type="submit"
                  className="flex-1 py-2 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30">
                  {current ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium ${toast.type === 'success' ? 'bg-gray-900' : 'bg-red-600'}`}>
          <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Courses;
