import { Request, Response, NextFunction } from "express";
import { role } from "../types/types";
export const roleAuth = (role: role) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.role !== role) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }
    next()
  };
};
