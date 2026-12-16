import { ApiError } from "../utils/ApiError.js";

// validate({ params, query, body }) → parsed data in req.validated.{params,query,body}
export const validate = (schemas) => (req, _res, next) => {
  const errors = [];
  req.validated = {};

  for (const key of ["params", "query", "body"]) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key]);
    if (result.success) {
      req.validated[key] = result.data;
    } else {
      errors.push(
        ...result.error.issues.map((i) => ({ field: [key, ...i.path].join("."), message: i.message }))
      );
    }
  }

  if (errors.length) return next(new ApiError(400, "Validation failed", errors));
  next();
};