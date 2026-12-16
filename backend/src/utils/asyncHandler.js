
export const asyncHandler = (fn) => {
    return async (req, res, next) => {
        try {
            await fn(req, res, next);
        } catch (error) {
            console.error("❌ Controller Error:", {
                method: req.method,
                url: req.originalUrl,
                message: error.message,
                stack: error.stack
            });

            next(error);
        }
    };
};
