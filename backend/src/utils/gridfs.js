import mongoose from "mongoose";
import { getBucket } from "../config/db.js";

export function uploadBuffer({ buffer, filename, contentType }) {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(filename, { contentType });
    stream.once("error", reject);
    stream.once("finish", () => resolve(stream.id));
    stream.end(buffer);
  });
}

export async function deleteFile(id) {
  try {
    await getBucket().delete(new mongoose.Types.ObjectId(id));
  } catch {
    /* file already gone: ignore */
  }
}

export async function findFile(id) {
  const files = await getBucket().find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
  return files[0] ?? null;
}

export const openDownload = (id) => getBucket().openDownloadStream(new mongoose.Types.ObjectId(id));