
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/User.js";

const getToken = (req) => {
    const cookieToken = req.cookies?.token;

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : null;

    return cookieToken || bearerToken;
};

const resolveUser = async (token) => {
    let payload;

    try {
        payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
        throw new ApiError(401, "Invalid or expired token");
    }

    const user = await User.findById(payload.sub);

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    return user;
};

export const protect = asyncHandler(async (req, res, next) => {
    console.log("Received cookies:", req.cookies);
console.log("JWT cookie:", req.cookies?.token ? "Found" : "Not found");
    const token = getToken(req);

    if (!token) {
        throw new ApiError(401, "Authentication required");
    }

    req.user = await resolveUser(token);

    next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
    const token = getToken(req);

    if (token) {
        req.user = await resolveUser(token);
    }

    next();
});

export const restrictTo = (...roles) => (req, res, next) => {
    if (!req.user) {
        return next(new ApiError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
        return next(
            new ApiError(403, "You do not have permission to do this")
        );
    }

    next();
};
