import 'dotenv/config';

const required = (key) => {
  const value = process.env[key];
  if (!value) throw new Error(`Falta ${key} en .env`);
  return value;
};

const secret = required('JWT_SECRET');
if (Buffer.byteLength(secret) < 32 || secret.startsWith('REEMPLAZAR_')) {
  throw new Error('JWT_SECRET debe ser aleatorio y tener al menos 32 bytes');
}

export const config = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '127.0.0.1',
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: secret,
  jwtIssuer: process.env.JWT_ISSUER || 'vacones-local',
  jwtAudience: process.env.JWT_AUDIENCE || 'vacones-app',
  bcsUrl: (process.env.BCS_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, ''),
  photoDir: required('PHOTO_DIR'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173'
};
