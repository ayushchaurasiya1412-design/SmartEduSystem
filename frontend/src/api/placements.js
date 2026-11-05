import api from './config';

export const getPlacements            = ()           => api.get('/placements').then(r => r.data);
export const createPlacement          = (data)       => api.post('/placements', data).then(r => r.data);
export const updatePlacement          = (id, data)   => api.put(`/placements/${id}`, data).then(r => r.data);
export const deletePlacement          = (id)         => api.delete(`/placements/${id}`).then(r => r.data);
export const applyForJob              = (data)       => api.post('/apply', data).then(r => r.data);
export const getApplications          = (email)      => api.get(`/applications${email ? `?email=${email}` : ''}`).then(r => r.data);
export const getDetailedApplications  = ()           => api.get('/applications/detailed').then(r => r.data);
export const updateApplicationStatus  = (id, status) => api.put(`/applications/${id}/status?status=${encodeURIComponent(status)}`).then(r => r.data);
