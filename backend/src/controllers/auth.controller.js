
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/User.js";


const signToken = (user) => {
    return jwt.sign(
        { sub: user.id },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRES_IN }
    );
};


const setTokenCookie = (res, token) => {
    res.cookie("token", token, {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000,
        path: "/"
    });
};


const sanitizeUser = (user) => {
    const userObject = user.toObject
        ? user.toObject()
        : { ...user };

    delete userObject.password;

    return userObject;
};


export const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.validated.body;


    if (await User.exists({ email })) {
        throw new ApiError(
            409,
            "Email is already registered"
        );
    }


    const user = await User.create({
        name,
        email,
        password
    });

  
    res.status(201).json(
        new ApiResponse(
            201,
            "User registered successfully",
            {
                user: sanitizeUser(user)
            }
        )
    );
});

export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.validated.body;

    
    const user = await User.findOne({ email })
        .select("+password");

    
    if (!user || !(await user.comparePassword(password))) {
        throw new ApiError(
            401,
            "Invalid email or password"
        );
    }

    
    const token = signToken(user);

    
    setTokenCookie(res, token);

    
    res.status(200).json(
        new ApiResponse(
            200,
            "Login successful",
            {
                user: sanitizeUser(user)
            }
        )
    );
});


export const me = asyncHandler(async (req, res) => {
    res.status(200).json(
        new ApiResponse(
            200,
            "User fetched successfully",
            {
                user: sanitizeUser(req.user)
            }
        )
    );
});


export const logout = asyncHandler(async (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    res.status(200).json(
        new ApiResponse(
            200,
            "Logout successful",
            null
        )
    );
});
