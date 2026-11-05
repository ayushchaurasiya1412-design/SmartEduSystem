import api from './config';

export const getMessages    = (email) => api.get(`/messages?email=${email}`).then(r => r.data);
export const sendMessage    = (data)  => api.post('/messages', data).then(r => r.data);
export const markMessageRead = (id)   => api.put(`/messages/${id}/read`).then(r => r.data);
export const deleteMessage  = (id)    => api.delete(`/messages/${id}`).then(r => r.data);
export const getUnreadCount = (email) => api.get(`/messages/unread-count?email=${email}`).then(r => r.data);
