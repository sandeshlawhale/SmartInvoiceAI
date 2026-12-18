import mongoose, { type Schema } from "mongoose";

/**
 * Registers a model once. The dev server keeps models in memory when files
 * change, and an old one silently drops new fields, so there it is replaced.
 */
export function defineModel<M>(name: string, schema: Schema): M {
  if (process.env.NODE_ENV === "development" && mongoose.models[name]) {
    mongoose.deleteModel(name);
  }
  return (mongoose.models[name] || mongoose.model(name, schema)) as unknown as M;
}
