import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';

test('three JPEG photos are uploaded under the analysis keys', async () => {
  const requests = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    requests.push({ method: req.method, url: req.url, body: Buffer.concat(chunks) });
    res.writeHead(200, { etag: '"test"' });
    res.end(req.method === 'GET' ? Buffer.from([0xff, 0xd8, 0xff, 0xd9]) : undefined);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes';
    process.env.DATABASE_URL = 'postgresql://unused@localhost:5432/unused';
    process.env.PHOTO_SOURCE = 's3';
    process.env.BCS_BUCKET = 'vacones-test';
    process.env.S3_ENDPOINT = `http://127.0.0.1:${server.address().port}`;
    process.env.AWS_DEFAULT_REGION = 'us-east-1';
    process.env.AWS_ACCESS_KEY_ID = 'test';
    process.env.AWS_SECRET_ACCESS_KEY = 'test';
    const { savePhotos, openPhoto } = await import('../src/service/photo.service.js');
    const analysisId = '9ab1d268-27cf-48cf-8250-295a70dc0ba5';
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const files = Array.from({ length: 3 }, () => ({ mimetype: 'image/jpeg', buffer: jpeg }));
    const keys = await savePhotos(analysisId, files);
    assert.deepEqual(keys, [1, 2, 3].map(n => `analyses/${analysisId}/${n}.jpg`));
    assert.equal(requests.length, 3);
    assert.ok(requests.every((request, index) =>
      request.method === 'PUT' && request.url.includes(keys[index]) && request.body.equals(jpeg)));
    const image = await openPhoto(keys[0]);
    const received = [];
    for await (const chunk of image.stream) received.push(chunk);
    assert.deepEqual(Buffer.concat(received), jpeg);
    assert.equal(requests[3].method, 'GET');
    assert.ok(requests[3].url.includes(keys[0]));
    await assert.rejects(openPhoto('../other.jpg'), { status: 404 });
  } finally {
    server.close();
  }
});
