import api from './client';

export const requestRegistrationOtp = (email) =>
  api.post('/auth/request-otp', { email });

export const verifyRegistrationOtp = (payload) =>
  api.post('/auth/verify-otp', payload);

export const register = (payload) => api.post('/auth/register', payload);

export const login = (payload) => api.post('/auth/login', payload);

export const getMe = () => api.get('/auth/me');

export const updateProfile = (payload) => api.patch('/auth/profile', payload);

export const getGoogleConnectUrl = () => api.get('/google/connect-url');
