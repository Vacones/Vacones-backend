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

const photoSource = process.env.PHOTO_SOURCE || 'local';
if (!['local', 's3'].includes(photoSource)) throw new Error('PHOTO_SOURCE debe ser local o s3');
if (photoSource === 's3' && !process.env.BCS_BUCKET) throw new Error('Falta BCS_BUCKET');

export const config = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '127.0.0.1',
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: secret,
  jwtIssuer: process.env.JWT_ISSUER || 'vacones-local',
  jwtAudience: process.env.JWT_AUDIENCE || 'vacones-app',
  bcsUrl: (process.env.BCS_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, ''),
  bcsServiceToken: process.env.BCS_SERVICE_TOKEN || '',
  photoSource,
  photoDir: photoSource === 'local' ? required('PHOTO_DIR') : null,
  photoBucket: process.env.BCS_BUCKET || '',
  s3Endpoint: process.env.S3_ENDPOINT || undefined,
  s3Region: process.env.AWS_DEFAULT_REGION || 'auto',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173'
};
