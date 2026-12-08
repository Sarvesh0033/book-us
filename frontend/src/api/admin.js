import { adminApi } from './client';

export const adminLogin = (payload) => adminApi.post('/admin/login', payload);

export const getAdminDashboard = () => adminApi.get('/admin/dashboard');

export const updateWithdrawalStatus = (id, payload) =>
  adminApi.patch(`/admin/withdrawals/${id}`, payload);
