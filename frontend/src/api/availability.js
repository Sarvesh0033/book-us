import api from './client';

export const getAvailability = () => api.get('/availability');

export const saveAvailability = (payload) => api.put('/availability', payload);
