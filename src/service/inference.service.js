import { config } from '../config.js';

export async function requestPrediction(analysisId, photoKeys) {
  const headers = { 'Content-Type': 'application/json' };
  if (config.bcsServiceToken) headers['X-BCS-Service-Token'] = config.bcsServiceToken;
  const response = await fetch(`${config.bcsUrl}/v1/predict`, {
    method: 'POST', headers,
    body: JSON.stringify({ analysis_id: analysisId, photo_keys: photoKeys }),
    signal: AbortSignal.timeout(300000)
  });
  if (!response.ok) throw new Error(`BCS respondió HTTP ${response.status}`);
  const result = await response.json();
  if (result.analysis_id !== analysisId ||
      (result.bcs !== null && (typeof result.bcs !== 'number' || result.bcs < 1 || result.bcs > 5))) {
    throw new Error('Respuesta inválida del servicio BCS');
  }
  return result;
}
