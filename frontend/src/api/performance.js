import api from './config';

export const getPerformanceAnalysis  = (email)        => api.get(`/analysis${email ? `?email=${email}` : ''}`).then(r => r.data);
export const getStudentPerformance   = (email)        => api.get(`/performance/student?email=${email}`).then(r => r.data);
export const getAllPerformance        = ()             => api.get('/performance/all').then(r => r.data);
export const saveStudentPerformance  = (data, byEmail) => api.post(`/performance/student?updated_by=${encodeURIComponent(byEmail)}`, data).then(r => r.data);
