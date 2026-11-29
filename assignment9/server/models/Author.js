import mongoose from 'mongoose';

export function applyToJSON(schema) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      return ret;
    },
  });
}

const currentYear = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      minlength: [1, 'Author name must be at least 1 character'],
      maxlength: [100, 'Author name must be at most 100 characters'],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, 'Birth year must be at least 1000'],
      max: [currentYear, `Birth year cannot exceed ${currentYear}`],
      validate: {
        validator: (v) => v === undefined || v === null || Number.isInteger(v),
        message: 'Birth year must be an integer',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

applyToJSON(authorSchema);

export const Author = mongoose.model('Author', authorSchema);