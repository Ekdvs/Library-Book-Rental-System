import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(5000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  RENTAL_FEE_PER_BOOK: z.coerce.number().positive().default(2),
  RENTAL_DAYS: z.coerce.number().int().positive().default(14),
  
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  parsed.error.issues.forEach((i) => console.error(` - ${i.path.join(".")}: ${i.message}`));
  process.exit(1);
}

export const env = parsed.data;