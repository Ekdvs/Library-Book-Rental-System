import { z } from "zod";
import { CATEGORIES, FORMATS } from "../constants.js";
import { emptyToUndefined, paginationQuery } from "./common.js";

export const listBooksQuery = paginationQuery.extend({
  search: emptyToUndefined(z.string().trim().max(100).optional()),
  category: emptyToUndefined(z.enum(CATEGORIES).optional()),
  format: emptyToUndefined(z.enum(FORMATS).optional()),
  availability: emptyToUndefined(z.enum(["available", "all"]).default("all")),
  sort: emptyToUndefined(z.enum(["title", "-title", "author", "-author", "newest"]).default("title")),
});

// multipart/form-data sends everything as strings, so formats may arrive as
// "Hardcover,Paperback" or as repeated fields (array)
const formatsField = z.preprocess(
  (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v),
  z
    .array(z.enum(FORMATS))
    .min(1, "Select at least one format")
    .refine((arr) => new Set(arr).size === arr.length, "Duplicate formats")
);

export const createBookBody = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  author: z.string().trim().min(1, "Author is required").max(120),
  description: z.string().trim().min(1, "Description is required").max(2000),
  category: z.enum(CATEGORIES),
  formats: formatsField,
  availableCopies: z.coerce.number().int().min(0),
});

export const updateBookBody = createBookBody.partial();