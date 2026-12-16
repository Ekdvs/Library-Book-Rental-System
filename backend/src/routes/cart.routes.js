import { Router } from "express";
import {
  addItem, clearCart, getCart, mergeGuestCart, removeItem, updateItem,
} from "../controllers/cart.controller.js";
import { optionalAuth, protect } from "../middleware/auth.js";
import { cartOwner } from "../middleware/cartOwner.js";
import { validate } from "../middleware/validate.js";
import { addItemBody, itemParams, updateItemBody } from "../validators/cart.js";

const CartRouter = Router();

// Needs a logged-in user (plus x-guest-id header)
CartRouter.post("/merge", protect, mergeGuestCart);

// Works for guests AND logged-in users
CartRouter.use(optionalAuth, cartOwner);

CartRouter.get("/", getCart);
CartRouter.delete("/", clearCart);
CartRouter.post("/items", validate({ body: addItemBody }), addItem);
CartRouter.patch("/items/:itemId", validate({ params: itemParams, body: updateItemBody }), updateItem);
CartRouter.delete("/items/:itemId", validate({ params: itemParams }), removeItem);

export default CartRouter;