const mongoose = require('mongoose');

const xpTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: [true, 'Assignment ID is required'],
    },
    assignmentTitle: {
      type: String,
      required: [true, 'Assignment title snapshot is required'],
      trim: true,
    },
    subjectName: {
      type: String,
      trim: true,
      default: '',
    },
    xpAwarded: {
      type: Number,
      required: [true, 'XP awarded is required'],
      enum: [5, 10],
    },
    completionType: {
      type: String,
      required: [true, 'Completion type is required'],
      enum: ['on-time', 'late'],
    },
    completedAt: {
      type: Date,
      required: [true, 'Completion timestamp is required'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate XP awards for the same user and assignment
xpTransactionSchema.index({ userId: 1, assignmentId: 1 }, { unique: true });
xpTransactionSchema.index({ userId: 1, completedAt: -1 });

const XpTransaction = mongoose.model('XpTransaction', xpTransactionSchema);

module.exports = XpTransaction;

