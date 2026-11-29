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
    
  })