import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// cookie first (browser), Bearer header second (Postman)
const getToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;
  const h = req.headers.authorization;
  return h?.startsWith("Bearer ") ? h.slice(7) : null;
};

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, "User no longer exists");
  return user;
}

export const protect = asyncHandler(async (req, _res, next) => {
  const token = getToken(req);
  if (!token) throw new ApiError(401, "Authentication required");
  req.user = await resolveUser(token);
  next();
});

// Cart routes: a missing OR stale token just means "guest"
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = getToken(req);
  if (token) {
    try {
      req.user = await resolveUser(token);
    } catch {
      /* treat as guest */
    }
  }
  next();
});

export const restrictTo =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user.role)
      ? next()
      : next(new ApiError(403, "You do not have permission to do this"));