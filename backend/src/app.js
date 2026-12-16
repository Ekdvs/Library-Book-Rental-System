
import cors from "cors";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import { env } from "./config/env.js";
import AuthRouter from "./routes/auth.routes.js";
import BookRouter from "./routes/book.routes.js";
import CartRouter from "./routes/cart.routes.js";
import orderRouter from "./routes/order.routes.js";
import { errorMiddleware, } from "./middleware/errorMiddleware.js";
import { errorHandler, notFound } from "./middleware/error.js";

const app = express();

// Security
app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

// CORS
app.use(
    cors({
        origin: env.CLIENT_URL.split(",").map((s) => s.trim()),
        credentials: true,
        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "x-guest-id"
        ],
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ]
    })
);

// Body parser
app.use(express.json({ limit: "100kb" }));

// Cookie parser - IMPORTANT
app.use(cookieParser());

// Logger
if (env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

// Health check
app.get("/api/health", (_req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Routes
app.use("/api/auth", AuthRouter);
app.use("/api/books", BookRouter);
app.use("/api/cart",CartRouter);
app.use("/api/orders", orderRouter);

// Error handling
app.use(notFound);
app.use(errorHandler);
app.use(errorMiddleware);


export default app;
