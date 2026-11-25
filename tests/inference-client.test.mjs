import test from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef';
process.env.DATABASE_URL = 'postgresql://unused:unused@localhost:5432/unused';
process.env.PHOTO_DIR = '/tmp';
process.env.BCS_SERVICE_URL = 'https://example.lambda-url.us-east-1.on.aws/';
process.env.BCS_SERVICE_TOKEN = 'test-service-token';

const { requestPrediction } = await import('../src/service/inference.service.js');

test('envía la petición al servicio BCS con su token privado', async () => {
  const originalFetch = globalThis.fetch;
  const id = 'e4f4d8da-d03a-4c39-b8fb-74bfbc1067bc';
  let called;
  globalThis.fetch = async (url, options) => {
    called = { url, options };
    return { ok: true, json: async () => ({ analysis_id: id, bcs: 3 }) };
  };
  try {
    assert.equal((await requestPrediction(id, [`analyses/${id}/1.jpg`])).bcs, 3);
    assert.equal(called.url, 'https://example.lambda-url.us-east-1.on.aws/v1/predict');
    assert.equal(called.options.headers['X-BCS-Service-Token'], 'test-service-token');
    assert.equal(called.options.signal.aborted, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
