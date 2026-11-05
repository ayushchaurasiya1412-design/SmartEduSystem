import api from './config';

export const getCourses       = ()                    => api.get('/courses').then(r => r.data);
export const createCourse     = (data)                => api.post('/courses', data).then(r => r.data);
export const updateCourse     = (id, data)            => api.put(`/courses/${id}`, data).then(r => r.data);
export const deleteCourse     = (id)                  => api.delete(`/courses/${id}`).then(r => r.data);
export const enrollInCourse   = (courseId, email)     => api.post(`/courses/${courseId}/enroll?student_email=${email}`).then(r => r.data);
export const getEnrollments   = (email)               => api.get(`/courses/enrollments?student_email=${email}`).then(r => r.data);
export const updateProgress   = (enrollmentId, prog)  => api.put(`/courses/enrollments/${enrollmentId}/progress?progress=${prog}`).then(r => r.data);
