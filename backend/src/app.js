import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import morgan from "morgan";
import AuthRouter from "./routes/auth.routes.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";

const app = express();

// cross-origin resource policy relaxed so the React app can show cover <img> from this API
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: env.CLIENT_URL.split(",").map((s) => s.trim()),
    allowedHeaders: ["Content-Type", "Authorization", "x-guest-id"],
  })
);
app.use(express.json({ limit: "100kb" }));
if (env.NODE_ENV === "development") app.use(morgan("dev"));

//difine routes
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", AuthRouter);

app.use(errorMiddleware);


export default app;
