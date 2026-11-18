import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const base = `http://${process.env.HOST || '127.0.0.1'}:${process.env.PORT || 3000}`;
let token;
async function call(method, url, body) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + url, {
    method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`${method} ${url}: HTTP ${response.status} ${JSON.stringify(result)}`);
  return result;
}
async function expectStatus(method, url, status, authorization) {
  const response = await fetch(base + url, { method, headers: authorization ? { Authorization: authorization } : {} });
  if (response.status !== status) throw new Error(`${method} ${url}: esperaba ${status}, recibió ${response.status}`);
}

const suffix = randomUUID().slice(0, 8);
const password = process.env.SMOKE_PASSWORD || `Prueba-Vacones-${randomUUID()}`;
console.log('Health:', await call('GET', '/health'));
await expectStatus('GET', '/api/me', 401);
await expectStatus('GET', '/api/me', 401, 'Bearer token-invalido');
const registration = await call('POST', '/api/auth/register', {
  full_name: 'Usuario de prueba', email: `prueba-${suffix}@example.test`, password
});
token = registration.token;
console.log('Usuario creado:', registration.user.id);
const loggedIn = await call('POST', '/api/auth/login', { email: registration.user.email, password });
if (loggedIn.user.id !== registration.user.id) throw new Error('Login devolvió otro usuario');
if ((await call('GET', '/api/me')).id !== registration.user.id) throw new Error('Perfil incorrecto');
const ranch = await call('POST', '/api/ranches', { name: `Rancho prueba ${suffix}` });
console.log('Rancho creado:', ranch.id);
const corral = await call('POST', `/api/ranches/${ranch.id}/corrals`, { name: 'Corral A' });
console.log('Corral creado:', corral.id);
const cow = await call('POST', `/api/ranches/${ranch.id}/cows`, {
  ear_tag: '1204', name: 'Vaca de prueba', corral_id: corral.id
});
console.log('Vaca creada:', cow.id, 'arete:', cow.ear_tag);
console.log('Vacas consultadas:', (await call('GET', `/api/ranches/${ranch.id}/cows`)).length);
console.log('Dashboard:', await call('GET', `/api/ranches/${ranch.id}/dashboard`));
if ((await call('GET', `/api/ranches/${ranch.id}/cows/${cow.id}/analyses`)).length !== 0) throw new Error('Historial inicial no vacío');
const ownerToken = token;
token = undefined;
const other = await call('POST', '/api/auth/register', {
  full_name: 'Otro usuario de prueba', email: `otro-${suffix}@example.test`, password
});
await expectStatus('GET', `/api/ranches/${ranch.id}/cows`, 404, `Bearer ${other.token}`);
token = ownerToken;
console.log('Autenticación y aislamiento entre ranchos: OK');

const paths = [process.env.PHOTO_1, process.env.PHOTO_2, process.env.PHOTO_3];
if (paths.every(Boolean)) {
  const analysis = await call('POST', `/api/ranches/${ranch.id}/cows/${cow.id}/analyses`, { capture_source: 'gallery' });
  const form = new FormData();
  for (let i = 0; i < paths.length; i++) {
    const bytes = await readFile(paths[i]);
    form.append('photos', new Blob([bytes], { type: 'image/jpeg' }), `${i + 1}.jpg`);
  }
  console.log('Fotos:', await call('POST', `/api/ranches/${ranch.id}/analyses/${analysis.id}/photos`, form));
  const prediction = await call('POST', `/api/ranches/${ranch.id}/analyses/${analysis.id}/predict`, {});
  console.log('Predicción:', prediction.prediction);
  if (prediction.prediction.bcs !== null) {
    console.log('BCS guardado:', await call('POST', `/api/ranches/${ranch.id}/analyses/${analysis.id}/confirm`, {}));
  }
} else {
  console.log('Prueba básica completa. Define PHOTO_1, PHOTO_2 y PHOTO_3 para probar también la predicción.');
}
