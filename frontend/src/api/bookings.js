import api from './client';

export const listBookings = (params = {}) => api.get('/bookings', { params });

export const updateBookingStatus = (id, payload) =>
  api.patch(`/bookings/${id}`, payload);

export const rescheduleBooking = (id, payload) =>
  api.patch(`/bookings/${id}/reschedule`, payload);
