import 'dotenv/config';
import assert from 'node:assert/strict';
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
const cowsUrl = `/api/ranches/${ranch.id}/cows`;
const cowUrl = `${cowsUrl}/${cow.id}`;
assert.equal(cow.weight_kg, null);
assert.equal(cow.age_months, null);
assert.equal(cow.days_in_milk, null);

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: ranch.timezone, year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const recorded = await call('POST', cowsUrl, {
  ear_tag: '1205', birth_date: today, weight_kg: 480.5, weight_measured_on: today
});
assert.equal(recorded.age_months, 0);
assert.equal(recorded.birth_date, today);
assert.equal(recorded.weight_kg, 480.5);
assert.equal(recorded.weight_measured_on, today);
const weighed = await call('PATCH', cowUrl, { weight_kg: 480, weight_measured_on: today });
assert.equal(weighed.weight_measured_on, today);
await call('PATCH', cowUrl, { name: 'Vaca renombrada' });
assert.equal((await call('GET', cowUrl)).weight_kg, 480);
assert.equal((await call('GET', cowUrl)).weight_measured_on, today);
const reweighed = await call('PATCH', cowUrl, { weight_kg: 495 });
assert.equal(reweighed.weight_kg, 495);
assert.equal(reweighed.weight_measured_on, null);
await assert.rejects(call('PATCH', cowUrl, { weight_kg: -1 }), /HTTP 400/);
await assert.rejects(call('PATCH', cowUrl, { birth_date: '2999-01-01' }), /HTTP 400/);
await assert.rejects(call('PATCH', cowUrl, { weight_kg: null, weight_measured_on: today }), /HTTP 400/);
const lactation = await call('POST', `${cowUrl}/lactations`, { calving_date: today });
const listed = (await call('GET', cowsUrl)).find(row => row.id === cow.id);
assert.equal(listed.weight_kg, 495);
assert.equal(listed.days_in_milk, 0);
await call('PATCH', `${cowUrl}/lactations/${lactation.id}/end`, { ended_on: today });
assert.equal((await call('GET', cowUrl)).days_in_milk, null);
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

const inviteUrl = `/api/ranches/${ranch.id}/invite-code`;
const code = (await call('GET', inviteUrl)).invite_code;
assert.match(code, /^[A-Z2-9]{8}$/);
assert.equal((await call('GET', inviteUrl)).invite_code, code);
token = other.token;
await assert.rejects(call('POST', '/api/ranches/join', { invite_code: 'ABC' }), /HTTP 400/);
// Lleva O e I, que nunca se generan, así que no puede existir.
await assert.rejects(call('POST', '/api/ranches/join', { invite_code: 'NOEXISTE' }), /HTTP 404/);
const joined = await call('POST', '/api/ranches/join', { invite_code: code.toLowerCase() });
assert.equal(joined.id, ranch.id);
assert.equal(joined.role, 'worker');
assert.equal((await call('POST', '/api/ranches/join', { invite_code: code })).role, 'worker');
assert.equal((await call('GET', '/api/ranches')).filter(row => row.id === ranch.id).length, 1);
await call('GET', `/api/ranches/${ranch.id}/cows`);
await assert.rejects(call('GET', inviteUrl), /HTTP 403/);
token = ownerToken;
const rotated = (await call('POST', inviteUrl)).invite_code;
assert.notEqual(rotated, code);
token = other.token;
await assert.rejects(call('POST', '/api/ranches/join', { invite_code: code }), /HTTP 404/);
token = ownerToken;
console.log('Código para unirse a un rancho: OK');

const invitationRanch = await call('POST', '/api/ranches', { name: `Invitaciones ${suffix}` });
const invitationsUrl = `/api/ranches/${invitationRanch.id}/invitations`;
const invitationBody = { email: other.user.email, role: 'viewer' };
const firstInvitation = await call('POST', invitationsUrl, invitationBody);
assert.equal(firstInvitation.status, 'pending');
await assert.rejects(call('POST', invitationsUrl, invitationBody), /HTTP 409/);
assert.equal((await call('GET', invitationsUrl)).length, 1);
await assert.rejects(call('POST', `/api/me/invitations/${firstInvitation.id}/accept`), /HTTP 404/);
token = other.token;
await assert.rejects(call('GET', `/api/ranches/${invitationRanch.id}/members`), /HTTP 404/);
assert.equal((await call('GET', '/api/me/invitations')).length, 1);
assert.equal((await call('POST', `/api/me/invitations/${firstInvitation.id}/decline`)).status, 'declined');
assert.equal((await call('GET', '/api/me/invitations')).length, 0);
await assert.rejects(call('POST', `/api/me/invitations/${firstInvitation.id}/accept`), /HTTP 404/);
token = ownerToken;
const secondInvitation = await call('POST', invitationsUrl, invitationBody);
token = other.token;
assert.equal((await call('POST', `/api/me/invitations/${secondInvitation.id}/accept`)).status, 'accepted');
assert.equal((await call('GET', '/api/me/invitations')).length, 0);
assert.equal((await call('GET', '/api/ranches')).find(row => row.id === invitationRanch.id).role, 'viewer');
await assert.rejects(call('POST', `/api/me/invitations/${secondInvitation.id}/accept`), /HTTP 404/);
token = ownerToken;
await assert.rejects(call('POST', invitationsUrl, invitationBody), /HTTP 409/);
token = undefined;
const manager = await call('POST', '/api/auth/register', {
  full_name: 'Encargado de prueba', email: `manager-${suffix}@example.test`, password
});
token = ownerToken;
const managerInvitation = await call('POST', invitationsUrl, { email: manager.user.email, role: 'manager' });
token = manager.token;
await call('POST', `/api/me/invitations/${managerInvitation.id}/accept`);
await assert.rejects(call('POST', invitationsUrl, { email: other.user.email, role: 'manager' }), /HTTP 403/);
token = undefined;
const worker = await call('POST', '/api/auth/register', {
  full_name: 'Trabajador de prueba', email: `worker-${suffix}@example.test`, password
});
token = manager.token;
const workerInvitation = await call('POST', invitationsUrl, { email: worker.user.email, role: 'worker' });
token = worker.token;
await call('POST', `/api/me/invitations/${workerInvitation.id}/accept`);
assert.equal((await call('GET', '/api/ranches')).find(row => row.id === invitationRanch.id).role, 'worker');
token = ownerToken;
console.log('Invitaciones de rancho: crear, rechazar, aceptar y permisos de encargado: OK');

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
