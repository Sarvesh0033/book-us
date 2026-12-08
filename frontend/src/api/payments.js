import api from './client';

export const getPaymentOverview = () => api.get('/payments');

export const updatePayoutDetails = (payload) =>
  api.put('/payments/payout-details', payload);

export const requestWithdrawal = (payload) =>
  api.post('/payments/withdraw', payload);
