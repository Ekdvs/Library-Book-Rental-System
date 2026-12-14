import mongoose from "mongoose";
import { env } from "./env.js";

let bucket;

export async function connectDB() {
  await mongoose.connect(env.MONGO_URI);
  bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "covers" });
  console.log("✅ MongoDB connected");
}

export function getBucket() {
  if (!bucket) throw new Error("GridFS bucket not ready. Call connectDB() first.");
  return bucket;
}