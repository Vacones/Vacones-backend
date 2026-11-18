import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function issueToken(userId) {
  return jwt.sign({}, config.jwtSecret, {
    algorithm: 'HS256', subject: userId, issuer: config.jwtIssuer,
    audience: config.jwtAudience, expiresIn: '8h'
  });
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    algorithms: ['HS256'], issuer: config.jwtIssuer, audience: config.jwtAudience
  }).sub;
}
