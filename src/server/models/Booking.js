import mongoose from "mongoose";

export const PAY_METHODS = ["resort", "bkash", "nagad", "card", "cash"];
export const BOOKING_STATUSES = ["Pending", "Confirmed", "Checked-in", "Checked-out", "Cancelled", "No-show"];

// A payment is stored INSIDE its booking (not in its own collection).
const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    method: { type: String, enum: PAY_METHODS, required: true },
    note: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }, // payments don't need their own id
);

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // "NCR-XXXXX", shown to the guest
    roomTypeSlug: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true, index: true },
    checkIn: { type: String, required: true, index: true }, // "YYYY-MM-DD"
    checkOut: { type: String, required: true, index: true }, // "YYYY-MM-DD"
    guests: { type: Number, required: true, min: 1 },
    guest: {
      name: { type: String, required: true },
      phone: { type: String, required: true, index: true },
      email: { type: String, default: "" },
      requests: { type: String, default: "" },
    },
    total: { type: Number, required: true }, // full price of the stay
    paid: { type: Number, default: 0 }, // paid so far
    payMethod: { type: String, enum: PAY_METHODS, required: true },
    payments: { type: [paymentSchema], default: [] },
    status: { type: String, enum: BOOKING_STATUSES, default: "Pending", index: true },
    paymentStatus: { type: String, enum: ["Unpaid", "Partial", "Paid"], default: "Unpaid" },
    source: { type: String, enum: ["website", "walk-in"], default: "website" },
    notes: { type: String, default: "" }, // staff notes
  },
  { timestamps: true },
);

// In development Next.js reloads this file after every save. A model can only be
// created once, so reuse the existing one if it is already there.
export const Booking = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
