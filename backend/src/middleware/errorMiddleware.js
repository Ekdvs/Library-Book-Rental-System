export const errorMiddleware = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        statusCode,
        message: err.message || "Internal Server Error",
        error: true,
        success: false,
        details: err.details || null
    });
};