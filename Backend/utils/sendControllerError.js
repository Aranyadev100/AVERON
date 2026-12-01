export const sendControllerError = (res, error) => {
    const statusCode = Number.isInteger(error?.statusCode) &&
        error.statusCode >= 400 &&
        error.statusCode < 600
        ? error.statusCode
        : 500;
    const message = statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : error?.message || "Unexpected error";

    if (statusCode >= 500) console.error(error);

    return res.status(statusCode).json({ success: false, message });
};
