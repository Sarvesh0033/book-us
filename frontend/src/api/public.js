import api from './client';

export const getPublicBusiness = (slug) => api.get(`/public/${slug}`);

export const getPublicSlots = (slug, params) =>
  api.get(`/public/${slug}/slots`, { params });

export const requestPublicBookingOtp = (slug, email) =>
  api.post(`/public/${slug}/otp`, { customerEmail: email });

export const verifyPublicBookingOtp = (slug, payload) =>
  api.post(`/public/${slug}/verify-otp`, payload);

export const createPublicBooking = (slug, payload) =>
  api.post(`/public/${slug}/bookings`, payload);

export const getBookingStatus = (params) =>
  api.get('/public/booking-status', { params });

export const cancelPublicBookingPayment = (payload) =>
  api.post('/public/booking-cancel', payload);
