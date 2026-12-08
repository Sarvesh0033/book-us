import Stripe from 'stripe';
import Availability from '../models/Availability.js';
import Booking from '../models/Booking.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import { sendBookingNotification } from '../utils/bookingNotifications.js';
import { buildCustomerCalendarUrl } from '../utils/calendarLink.js';
import { createBookingCalendarEvent } from '../utils/googleCalendar.js';
import { createAndSendEmailOtp, verifyEmailOtp } from '../utils/otp.js';
import { timesOverlap } from '../utils/overlap.js';
import { createBookingPayoutTransaction } from '../utils/wallet.js';

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  if (!key || key.includes('your_stripe')) return null;
  return new Stripe(key);
};

const toStripeAmount = (price = 0) => Math.max(0, Math.round(Number(price || 0) * 100));

const calculatePlatformSplit = (amount = 0) => {
  const platformFeeAmount = Math.round(amount * 0.1);
  const providerPayoutAmount = Math.max(0, amount - platformFeeAmount);
  return { platformFeeAmount, providerPayoutAmount };
};

const getBusinessBySlug = async (slug) => {
  return User.findOne({ slug: String(slug || '').toLowerCase().trim() });
};

const findActiveSlotBookings = async ({ userId, date }) => {
  return Booking.find({
    userId,
    date,
    status: { $nin: ['cancelled', 'payment_failed'] },
  }).lean();
};

const toMinutes = (time = '00:00') => {
  const [h, m] = String(time).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const fromMinutes = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

export const getPublicBusiness = async (req, res) => {
  try {
    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    const services = await Service.find({
      userId: business._id,
      isActive: true,
      isDeleted: { $ne: true },
    }).sort({ createdAt: 1 });

    res.json({
      business: {
        id: business._id,
        name: business.name,
        businessName: business.businessName,
        businessDescription: business.businessDescription,
        slug: business.slug,
        brandTheme: business.brandTheme,
        brandAccent: business.brandAccent,
        timezone: business.timezone,
      },
      services,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getPublicSlots = async (req, res) => {
  try {
    const { serviceId, date } = req.query;
    if (!serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      return res.status(400).json({ message: 'Valid serviceId and date (YYYY-MM-DD) are required' });
    }

    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    const service = await Service.findOne({
      _id: serviceId,
      userId: business._id,
      isActive: true,
      isDeleted: { $ne: true },
    });

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const [year, month, day] = String(date).split('-').map(Number);
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

    const [availability, activeBookings] = await Promise.all([
      Availability.findOne({ userId: business._id, dayOfWeek }).lean(),
      findActiveSlotBookings({ userId: business._id, date: String(date) }),
    ]);

    if (!availability || !Array.isArray(availability.slots) || availability.slots.length === 0) {
      return res.json({ slots: [] });
    }

    const duration = Math.max(5, Number(service.duration || 30));
    const slots = [];

    for (const windowSlot of availability.slots) {
      const windowStart = toMinutes(windowSlot.startTime);
      const windowEnd = toMinutes(windowSlot.endTime);

      for (let cursor = windowStart; cursor + duration <= windowEnd; cursor += duration) {
        const startTime = fromMinutes(cursor);
        const endTime = fromMinutes(cursor + duration);

        const isTaken = activeBookings.some((booking) =>
          timesOverlap(startTime, endTime, booking.startTime, booking.endTime)
        );

        if (!isTaken) {
          slots.push({ startTime, endTime });
        }
      }
    }

    res.json({ slots });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const requestPublicBookingOtp = async (req, res) => {
  try {
    const email = String(req.body.customerEmail || req.body.email || '').toLowerCase().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    const result = await createAndSendEmailOtp({ email, purpose: 'booking' });
    res.json({
      message:
        result.delivery === 'dev'
          ? `Verification code generated (dev mode): ${result.devOtp}`
          : 'Verification code sent to your email',
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not send verification code', error: error.message });
  }
};

export const verifyPublicBookingOtp = async (req, res) => {
  try {
    const { customerEmail, emailOtp } = req.body;
    
    if (!customerEmail || !emailOtp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const otpResult = await verifyEmailOtp({
      email: customerEmail,
      purpose: 'booking',
      code: emailOtp,
      consume: false,
    });

    if (!otpResult.verified) {
      return res.status(400).json({ message: otpResult.reason || 'Invalid OTP' });
    }

    res.json({ message: 'OTP verified' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createPublicBooking = async (req, res) => {
  try {
    const { serviceId, customerName, customerEmail, customerAvatar, date, startTime, endTime, notes, emailOtp } = req.body;

    if (!serviceId || !customerName || !customerEmail || !date || !startTime || !endTime) {
      return res.status(400).json({ message: 'All booking fields are required' });
    }

    const normalizedCustomerEmail = customerEmail.toLowerCase().trim();

    const business = await getBusinessBySlug(req.params.slug);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    const service = await Service.findOne({
      _id: serviceId,
      userId: business._id,
      isActive: true,
      isDeleted: { $ne: true },
    });
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const bookings = await findActiveSlotBookings({ userId: business._id, date });

    const hasConflict = bookings.some((booking) => (
      timesOverlap(startTime, endTime, booking.startTime, booking.endTime)
    ));

    if (hasConflict) {
      return res.status(409).json({ message: 'That slot is no longer available' });
    }

    const otpResult = await verifyEmailOtp({
      email: normalizedCustomerEmail,
      purpose: 'booking',
      code: emailOtp,
      consume: true,
    });

    if (!otpResult.verified) {
      return res.status(400).json({ message: otpResult.reason || 'Email verification is required' });
    }

    const amount = toStripeAmount(service.price);
    const { platformFeeAmount, providerPayoutAmount } = calculatePlatformSplit(amount);
    const currency = 'inr';
    const stripe = amount > 0 ? getStripe() : null;

    if (amount > 0 && !stripe) {
      return res.status(503).json({ message: 'Stripe payments are not configured yet' });
    }

    const customerCalendarUrl = buildCustomerCalendarUrl({
      business,
      service,
      booking: { date, startTime, endTime, customerName, customerEmail: normalizedCustomerEmail, notes },
    });

    const booking = await Booking.create({
      userId: business._id,
      serviceId,
      customerName,
      customerEmail: normalizedCustomerEmail,
      customerAvatar: customerAvatar || 'A1.png',
      date,
      startTime,
      endTime,
      notes: notes || '',
      amount,
      platformFeeAmount,
      providerPayoutAmount,
      payoutStatus: amount > 0 ? 'pending' : 'not_required',
      currency,
      paymentStatus: amount > 0 ? 'pending' : 'not_required',
      status: amount > 0 ? 'pending_payment' : 'confirmed',
      customerCalendarUrl,
    });

    if (amount === 0) {
      try {
        const calendarResult = await createBookingCalendarEvent({ business, service, booking });
        booking.googleEventId = calendarResult.googleEventId || '';
        booking.customerCalendarUrl = calendarResult.customerCalendarUrl;
        await booking.save();
      } catch (calendarError) {
        booking.customerCalendarUrl = customerCalendarUrl;
        await booking.save();
      }

      let emailResult = { sent: 'processing' };
      sendBookingNotification({ business, service, booking, type: 'confirmed' })
        .catch(emailError => console.error('Booking confirmation email failed:', emailError.message));

      return res.status(201).json({
        message: 'Booking confirmed',
        booking,
        customerCalendarUrl: booking.customerCalendarUrl,
        email: emailResult,
      });
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: normalizedCustomerEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name: service.name,
              description: `${date} ${startTime}-${endTime}`,
            },
          },
        },
      ],
      metadata: {
        bookingId: String(booking._id),
      },
      success_url: `${clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}&slug=${business.slug}`,
      cancel_url: `${clientUrl}/booking/cancelled?booking_id=${booking._id}&slug=${business.slug}`,
    });

    booking.stripeSessionId = session.id;
    await booking.save();

    res.status(201).json({
      message: 'Continue to payment',
      bookingId: booking._id,
      checkoutUrl: session.url,
    });
  } catch (error) {
    const errorMsg = error.type?.includes('Stripe') ? (error.raw?.message || error.message) : 'Server error: ' + error.message;
    res.status(error.statusCode || 500).json({ message: errorMsg, error: error.message });
  }
};

const confirmPaidBooking = async ({ booking, business, service, session }) => {
  if (booking.status === 'confirmed' && booking.paymentStatus === 'paid') {
    return booking;
  }

  const conflictingBookings = await Booking.find({
    _id: { $ne: booking._id },
    userId: booking.userId,
    date: booking.date,
    status: 'confirmed',
  });

  const hasConflict = conflictingBookings.some((candidate) => (
    timesOverlap(booking.startTime, booking.endTime, candidate.startTime, candidate.endTime)
  ));

  if (hasConflict) {
    booking.status = 'payment_failed';
    booking.paymentStatus = 'failed';
    await booking.save();
    throw new Error('This slot is no longer available. No booking was created.');
  }

  booking.status = 'confirmed';
  booking.paymentStatus = 'paid';
  booking.payoutStatus = booking.providerPayoutAmount > 0 ? 'available' : 'not_required';

  try {
    const calendarResult = await createBookingCalendarEvent({ business, service, booking });
    booking.googleEventId = calendarResult.googleEventId || '';
    booking.customerCalendarUrl = calendarResult.customerCalendarUrl || booking.customerCalendarUrl;
  } catch (calendarError) {
    console.error('Google Calendar confirmation failed:', calendarError.message);
  }

  await booking.save();
  await createBookingPayoutTransaction({
    booking,
    description: `Booking payment from ${booking.customerName || 'Customer'}`,
  });

  sendBookingNotification({ business, service, booking, type: 'confirmed' })
    .catch(emailError => console.error('Booking confirmation email failed:', emailError.message));

  return booking;
};

export const getBookingStatus = async (req, res) => {
  try {
    const { session_id: sessionId, booking_id: bookingId } = req.query;
    const query = sessionId ? { stripeSessionId: sessionId } : { _id: bookingId };

    if (!sessionId && !bookingId) {
      return res.status(400).json({ message: 'Booking identifier is required' });
    }

    let booking = await Booking.findOne(query).populate('serviceId', 'name duration price');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (sessionId && booking.status === 'pending_payment') {
      const stripe = getStripe();
      if (!stripe) {
        return res.status(503).json({ message: 'Stripe payments are not configured yet' });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== 'paid') {
        booking.status = 'payment_failed';
        booking.paymentStatus = 'failed';
        await booking.save();
        return res.status(402).json({ message: 'Payment was not successful. No booking was created.', booking });
      }

      const [business, service] = await Promise.all([
        User.findById(booking.userId),
        Service.findById(booking.serviceId),
      ]);

      if (!business || !service) {
        return res.status(404).json({ message: 'Booking business or service was not found' });
      }

      await confirmPaidBooking({ booking, business, service, session });
      booking = await Booking.findById(booking._id).populate('serviceId', 'name duration price');
    }

    res.json({ booking });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const cancelPublicBookingPayment = async (req, res) => {
  try {
    const { booking_id: bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking identifier is required' });
    }

    const booking = await Booking.findOne({ _id: bookingId, status: 'pending_payment' });
    if (!booking) {
      return res.json({ message: 'No pending booking to cancel' });
    }

    booking.status = 'payment_failed';
    booking.paymentStatus = 'failed';
    await booking.save();

    res.json({ message: 'Payment was not completed. No booking was created.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const handleStripeWebhook = async (req, res) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  const signature = req.headers['stripe-signature'];

  if (!stripe || !webhookSecret) {
    return res.status(503).json({ message: 'Stripe webhook is not configured' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      if (session.payment_status === 'paid') {
        const bookingId = session.metadata?.bookingId;
        const booking = bookingId
          ? await Booking.findById(bookingId)
          : await Booking.findOne({ stripeSessionId: session.id });

        if (booking && booking.status === 'pending_payment') {
          const [business, service] = await Promise.all([
            User.findById(booking.userId),
            Service.findById(booking.serviceId),
          ]);
          if (business && service) {
            await confirmPaidBooking({ booking, business, service, session });
          }
        }
      }
    } else if (event.type === 'checkout.session.expired') {
      const session = event.data.object;
      const bookingId = session.metadata?.bookingId;
      const booking = bookingId
        ? await Booking.findOne({ _id: bookingId, status: 'pending_payment' })
        : await Booking.findOne({ stripeSessionId: session.id, status: 'pending_payment' });

      if (booking) {
        booking.status = 'payment_failed';
        booking.paymentStatus = 'failed';
        await booking.save();
      }
    }

    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ message: 'Webhook handler failed', error: error.message });
  }
};
