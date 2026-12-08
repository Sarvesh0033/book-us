import api from './client';

export const listServices = () => api.get('/services');

export const createService = (payload) => api.post('/services', payload);

export const updateService = (id, payload) => api.patch(`/services/${id}`, payload);

export const deleteService = (id) => api.delete(`/services/${id}`);
