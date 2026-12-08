import WalletTransaction from '../models/WalletTransaction.js';
import Withdrawal from '../models/Withdrawal.js';

export const getWalletSummary = async (userId) => {
  const [walletRows, withdrawalRows] = await Promise.all([
    WalletTransaction.aggregate([
      { $match: { userId } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Withdrawal.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', total: { $sum: '$amount' } } },
    ]),
  ]);

  const walletMap = walletRows.reduce((acc, row) => {
    acc[row._id] = row.total || 0;
    return acc;
  }, {});

  const withdrawalMap = withdrawalRows.reduce((acc, row) => {
    acc[row._id] = row.total || 0;
    return acc;
  }, {});

  const earned = walletMap.booking_payout || 0;
  const heldWithdrawals = walletMap.withdrawal_hold || 0;
  const reversedWithdrawals = walletMap.withdrawal_reversal || 0;
  const available = Math.max(0, earned - heldWithdrawals + reversedWithdrawals);
  const pendingWithdrawals = (withdrawalMap.pending || 0) + (withdrawalMap.processing || 0);
  const paidWithdrawals = withdrawalMap.paid || 0;

  return {
    available,
    earned,
    pendingWithdrawals,
    paidWithdrawals,
  };
};

export const createBookingPayoutTransaction = async ({ booking, description }) => {
  if (!booking?.providerPayoutAmount || booking.providerPayoutAmount <= 0) {
    return null;
  }

  const existing = await WalletTransaction.findOne({
    bookingId: booking._id,
    type: 'booking_payout',
  });

  if (existing) {
    return existing;
  }

  return WalletTransaction.create({
    userId: booking.userId,
    bookingId: booking._id,
    type: 'booking_payout',
    amount: booking.providerPayoutAmount,
    status: 'completed',
    description: description || 'Booking payment',
  });
};
