import multer from "multer";

export function apiNotFoundHandler(req, res) {
  const message = `API endpoint not found: ${req.method} ${req.originalUrl}`;
  res.status(404).json({
    error: message,
    message,
    code: "NOT_FOUND",
  });
}

export function globalErrorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message = err.message || "File upload failed.";
    return res.status(400).json({
      error: message,
      message,
      code: "UPLOAD_ERROR",
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    const message = "Malformed JSON request body.";
    return res.status(400).json({
      error: message,
      message,
      code: "INVALID_JSON",
    });
  }

  const statusCode = Number(err?.statusCode) || 500;
  const message = err?.message || "Internal server error.";
  const code = err?.code || (statusCode >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR");

  return res.status(statusCode).json({
    error: message,
    message,
    code,
  });
}
