import { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils/HttpError.js";

export const errorMiddleware = (
  err: Error & { code?: string; statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  if (err.code === "P2002") {
    return res.status(409).json({ message: "Record already exists" });
  }
  if (err.code === "P2025") {
    return res.status(404).json({ message: "Record not found" });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "File too large. Maximum size is 10MB." });
  }
  if (err.code === "LIMIT_FILE_COUNT") {
    return res.status(400).json({ message: "Too many files. Maximum is 5 per upload." });
  }
  if (err.name === "MulterError" || err.message?.includes("Unsupported file type")) {
    return res.status(400).json({ message: err.message });
  }

  console.error(err);
  res.status(500).json({ message: err.message || "Internal server error" });
};
