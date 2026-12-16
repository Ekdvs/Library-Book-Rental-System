import { ApiError } from "../utils/ApiError.js";

export const validate = (schemas) => (req, res, next) => {
  try {
    req.validated = {};

    for (const [key, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[key]);

      if (!result.success) {
        throw new ApiError(
          400,
          "Validation failed",
          result.error.issues
        );
      }

      req.validated[key] = result.data;
    }

    next();
  } catch (error) {
    console.error("Validation Middleware Error:", error);
    next(error);
  }
};