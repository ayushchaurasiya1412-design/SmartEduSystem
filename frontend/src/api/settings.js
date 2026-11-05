import api from './config';

export const getPreferences  = (userId) => api.get(`/settings/preferences/${userId}`).then(r => r.data);
export const savePreferences = (userId, data) => api.put(`/settings/preferences/${userId}`, data).then(r => r.data);
