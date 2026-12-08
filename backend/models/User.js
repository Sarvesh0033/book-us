import mongoose from 'mongoose';

const payoutDetailsSchema = new mongoose.Schema(
  {
    accountHolderName: { type: String, default: '', trim: true },
    bankName: { type: String, default: '', trim: true },
    accountLast4: { type: String, default: '' },
    ifsc: { type: String, default: '', trim: true },
    upiId: { type: String, default: '', trim: true },
    isComplete: { type: Boolean, default: false },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    businessName: {
      type: String,
      default: '',
      trim: true,
    },
    businessDescription: {
      type: String,
      default: '',
      trim: true,
    },
    brandTheme: {
      type: String,
      default: 'emerald',
    },
    brandAccent: {
      type: String,
      default: '#047857',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    googleCalendarConnected: {
      type: Boolean,
      default: false,
    },
    googleCalendarId: {
      type: String,
      default: 'primary',
    },
    googleRefreshToken: {
      type: String,
      default: '',
    },
    payoutDetails: {
      type: payoutDetailsSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
