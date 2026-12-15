import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Report title is required'],
    },
    type: {
      type: String,
      enum: ['DAILY', 'WEEKLY', 'INCIDENT', 'ANALYST_ACTIVITY'],
      required: true,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    generatedByName: {
      type: String,
    },
    period: {
      from: { type: Date },
      to: { type: Date },
    },
    filePath: {
      type: String,
      default: '',
    },
    summary: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;
