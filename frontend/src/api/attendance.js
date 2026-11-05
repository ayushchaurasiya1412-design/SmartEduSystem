import api from './config';

export const getAttendance = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.student_email) params.append('student_email', filters.student_email);
  if (filters.subject)       params.append('subject', filters.subject);
  if (filters.date)          params.append('date', filters.date);
  return api.get(`/attendance?${params}`).then(r => r.data);
};

export const markAttendance    = (data)   => api.post('/attendance', data).then(r => r.data);
export const updateAttendance  = (id, data) => api.put(`/attendance/${id}`, data).then(r => r.data);
export const deleteAttendance  = (id)     => api.delete(`/attendance/${id}`).then(r => r.data);
export const getAttendanceSummary = (email) => api.get(`/attendance/summary?student_email=${email}`).then(r => r.data);
