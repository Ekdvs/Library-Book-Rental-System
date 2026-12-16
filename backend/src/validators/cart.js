import { z } from "zod";
import { FORMATS, MAX_QTY_PER_ITEM } from "../constants.js";
import { objectId } from "./common.js";

export const guestIdSchema = z.string().uuid();

export const addItemBody = z.object({
  bookId: objectId,
  format: z.enum(FORMATS),
  quantity: z.coerce.number().int().min(1).max(MAX_QTY_PER_ITEM).default(1),
});

export const updateItemBody = z.object({
  quantity: z.coerce.number().int().min(1).max(MAX_QTY_PER_ITEM),
});

export const itemParams = z.object({ itemId: objectId });