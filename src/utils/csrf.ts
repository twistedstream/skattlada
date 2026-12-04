import {
  DoubleCsrfConfigOptions,
  DoubleCsrfProtection,
  doubleCsrf,
} from "csrf-csrf";
import { Request, Response } from "express";
import { randomUUID } from "node:crypto";

import { csrfSecret } from "./config";

const doubleCsrfOptions: DoubleCsrfConfigOptions = {
  getSecret: () => csrfSecret,
  getSessionIdentifier: (req) => req.session?.csrfSessionId ?? "",
  getCsrfTokenFromRequest: (req) => req.body?.csrf_token,
  cookieOptions: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
};

const { generateCsrfToken: createToken, doubleCsrfProtection } =
  doubleCsrf(doubleCsrfOptions);

export function generateCsrfToken(
  req: Request,
  res: Response,
  overwrite = false,
): string {
  req.session ??= {};
  req.session.csrfSessionId ??= randomUUID();
  return createToken(req, res, { overwrite });
}

export const validateCsrfToken: () => DoubleCsrfProtection = () =>
  doubleCsrfProtection;
