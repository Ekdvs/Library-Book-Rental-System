import { z } from "zod";
import mongoose from "mongoose";

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const idParams = z.object({
  id: z.string().trim().min(1).max(100).refine(
    (value) =>
      mongoose.isValidObjectId(value) ||
      /^ORD-\d{8}-[A-F0-9]{6}$/i.test(value),
    "Invalid order ID"
  )
});
// Treat "" (empty form field / empty query param) as "not provided"
export const emptyToUndefined = (schema) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema);

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});