import jwt from 'jsonwebtoken';

export function generateToken(payload: object, expiresIn?: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  const expiry = expiresIn ?? process.env.JWT_EXPIRES_IN ?? '7d';
  return jwt.sign(payload, secret, { expiresIn: expiry } as jwt.SignOptions);
}

export function verifyToken(token: string): jwt.JwtPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  return jwt.verify(token, secret) as jwt.JwtPayload;
}
