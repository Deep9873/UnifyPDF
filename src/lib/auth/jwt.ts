import jwt from "jsonwebtoken";

export type AppJwtPayload = {
  userId: string;
  email?: string;
  role?: string;
  plan?: "FREE" | "PRO" | string;
  iat?: number;
  exp?: number;
};

const JWT_SECRET = process.env.JWT_SECRET || "change-me-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export function signJwt(payload: AppJwtPayload): string {
  const options: jwt.SignOptions = {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  };
  return jwt.sign(payload, JWT_SECRET, {
    ...options,
  });
}

export function verifyJwt(token: string): AppJwtPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded || typeof decoded !== "object" || !("userId" in decoded)) {
      return null;
    }
    return decoded as AppJwtPayload;
  } catch {
    return null;
  }
}
