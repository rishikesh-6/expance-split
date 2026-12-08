import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // The exact calculated share this user owes for this expense
    shareAmount: {
      type: Number,
      required: true,
      min: [0, 'Share amount must be non-negative'],
    },
    // Raw inputs based on splitType
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    exactAmount: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    category: {
      type: String,
      enum: [
        'Food & Dining',
        'Groceries',
        'Transportation',
        'Housing & Rent',
        'Utilities',
        'Entertainment',
        'Travel',
        'Shopping',
        'Health',
        'General & Other',
      ],
      default: 'General & Other',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group ID is required'],
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Paid By user is required'],
    },
    splitType: {
      type: String,
      enum: ['EQUAL', 'UNEQUAL', 'PERCENTAGE', 'EXACT'],
      required: true,
      default: 'EQUAL',
    },
    participants: {
      type: [participantSchema],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'Expense must have at least one participant',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const Expense = mongoose.model('Expense', expenseSchema);
