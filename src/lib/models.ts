// ── سجل التبرعات ─────────────────────────────────────────────
/**
 * كل تبرع يسجّله المتبرع يُحفظ هنا بحالة «بانتظار التأكيد»،
 * ولا يُحتسب في الإحصائيات ولوحة الأكثر تبرعاً إلا بعد تأكيد الإدارة.
 */
const donationSchema = new Schema(
  {
    donorId: { type: Schema.Types.ObjectId, ref: 'Donor', required: true, index: true },
    type: { type: String, enum: Object.keys(DONATION_TYPES), required: true },
    donatedAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'rejected'], default: 'pending', index: true },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: String, default: '' },
  },
  { timestamps: true },
);
donationSchema.index({ status: 1, donorId: 1 });
export type DonationDoc = InferSchemaType<typeof donationSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date };
export const Donation: Model<InferSchemaType<typeof donationSchema>> = models.Donation || model('Donation', donationSchema);

import mongoose, { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';
import { BLOOD_TYPES, DONATION_TYPES, QUOTE_KINDS, QUOTE_PLACEMENTS, REPORT_REASONS } from './constants';

/* ── الحسابات ───────────────────────────────────────────── */
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: '' },
    image: { type: String, default: '' },
    googleId: { type: String, index: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    banned: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User: Model<InferSchemaType<typeof userSchema>> = models.User || model('User', userSchema);

/* ── المتبرعون ─────────────────────────────────────────── */
const donorSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    bloodType: { type: String, enum: BLOOD_TYPES, required: true },
    phone: { type: String, required: true, unique: true },
    stateCode: { type: String, required: true },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    sex: { type: String, enum: ['male', 'female'], required: true },
    showPhone: { type: Boolean, default: true },
    /** موافقة صريحة على ظهور الاسم (الأول + الحرف الأول من العائلة) في لوحة الأكثر تبرعاً — مغلقة افتراضياً */
    showOnLeaderboard: { type: Boolean, default: false },
    phoneConsentAt: { type: Date, required: true },
    visible: { type: Boolean, default: true },
    suspended: { type: Boolean, default: false },
    suspendedReason: { type: String, default: '' },
    lastDonationAt: { type: Date, default: null },
    lastDonationType: { type: String, enum: Object.keys(DONATION_TYPES), default: undefined },
    unavailableUntil: { type: Date, default: null },
    awaitingConfirm: { type: Boolean, default: false },
    availableNotifiedAt: { type: Date, default: null },
    lastConfirmedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
donorSchema.index({ bloodType: 1, stateCode: 1, visible: 1, suspended: 1 });
donorSchema.index({ unavailableUntil: 1, awaitingConfirm: 1 });
export type DonorDoc = InferSchemaType<typeof donorSchema> & { _id: mongoose.Types.ObjectId };
export const Donor: Model<InferSchemaType<typeof donorSchema>> = models.Donor || model('Donor', donorSchema);

/* ── الولايات ─────────────────────────────────────────── */
const stateSchema = new Schema({
  code: { type: String, required: true, unique: true },
  nameAr: { type: String, required: true },
  nameEn: { type: String, required: true },
  neighbors: { type: [String], default: [] },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});
export type StateDoc = InferSchemaType<typeof stateSchema> & { _id: mongoose.Types.ObjectId };
export const State: Model<InferSchemaType<typeof stateSchema>> = models.State || model('State', stateSchema);

/* ── فصائل الدم ───────────────────────────────────────── */
const bloodTypeSchema = new Schema({
  code: { type: String, enum: BLOOD_TYPES, required: true, unique: true },
  note: { type: String, default: '' },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});
export const BloodTypeModel: Model<InferSchemaType<typeof bloodTypeSchema>> =
  models.BloodType || model('BloodType', bloodTypeSchema);

/* ── البلاغات ─────────────────────────────────────────── */
const reportSchema = new Schema(
  {
    donorId: { type: Schema.Types.ObjectId, ref: 'Donor', required: true, index: true },
    reason: { type: String, enum: Object.keys(REPORT_REASONS), required: true },
    note: { type: String, default: '', maxlength: 500 },
    reporterHash: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open', index: true },
  },
  { timestamps: true },
);
reportSchema.index({ donorId: 1, reporterHash: 1 }, { unique: true });
export type ReportDoc = InferSchemaType<typeof reportSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date };
export const Report: Model<InferSchemaType<typeof reportSchema>> = models.Report || model('Report', reportSchema);

/* ── سجل كشف الأرقام (يُحذف تلقائياً بعد 30 يوماً) ──────── */
const revealSchema = new Schema({
  donorId: { type: Schema.Types.ObjectId, ref: 'Donor', required: true },
  ipHash: { type: String, required: true, index: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});
export const RevealLog: Model<InferSchemaType<typeof revealSchema>> = models.RevealLog || model('RevealLog', revealSchema);

/* ── العبارات والنصوص ─────────────────────────────────── */
const quoteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 400 },
    kind: { type: String, enum: Object.keys(QUOTE_KINDS), default: 'human' },
    source: { type: String, default: '', maxlength: 200 },
    placements: { type: [String], enum: Object.keys(QUOTE_PLACEMENTS), default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export type QuoteDoc = InferSchemaType<typeof quoteSchema> & { _id: mongoose.Types.ObjectId };
export const Quote: Model<InferSchemaType<typeof quoteSchema>> = models.Quote || model('Quote', quoteSchema);

/* ── سجل الإدارة ──────────────────────────────────────── */
const auditSchema = new Schema({
  adminEmail: { type: String, required: true },
  action: { type: String, required: true },
  target: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, index: true },
});
export const AuditLog: Model<InferSchemaType<typeof auditSchema>> = models.AuditLog || model('AuditLog', auditSchema);
