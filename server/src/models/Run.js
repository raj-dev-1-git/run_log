import mongoose from 'mongoose';

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

const runSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    model: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    dataset: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    hyperparameters: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      validate: {
        validator: (value) => value === undefined || isPlainObject(value),
        message: 'Hyperparameters must be a plain object.',
      },
    },
    accuracy: {
      type: Number,
      min: 0,
      max: 1,
    },
    loss: {
      type: Number,
      min: 0,
    },
    notes: {
      type: String,
      maxlength: 5000,
    },
  },
  {
    timestamps: true,
    minimize: false,
  },
);

const Run = mongoose.model('Run', runSchema);

export default Run;
