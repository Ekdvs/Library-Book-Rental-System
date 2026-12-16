import { ApiError } from "../utils/ApiError.js";
import { guestIdSchema } from "../validators/cart.js";

// Decides whose cart we're touching: logged-in user, or guest (x-guest-id header)
export const cartOwner = (req, _res, next) => {
  if (req.user) {
    req.cartOwner = { user: req.user._id };
    return next();
  }
  const parsed = guestIdSchema.safeParse(req.headers["x-guest-id"]);
  if (!parsed.success) {
    return next(new ApiError(400, "Send a valid UUID in the x-guest-id header when not logged in"));
  }
  req.cartOwner = { guestId: parsed.data };
  next();
};