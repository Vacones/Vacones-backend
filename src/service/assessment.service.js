import { transaction } from '../db.js';
import { HttpError } from '../http.js';
import { AnalysisModel } from '../model/analysis.model.js';
import { AssessmentModel } from '../model/assessment.model.js';

export function confirmAssessment(ranchId, cowId, analysisId, userId, notes) {
  return transaction(async client => {
    const analysis = await new AnalysisModel(client).completedForUpdate(ranchId, cowId, analysisId);
    if (!analysis) throw new HttpError(409, 'El análisis no está completado');
    const assessments = new AssessmentModel(client);
    return await assessments.insert(ranchId, cowId, analysisId, userId, analysis.predicted_bcs, notes)
      || await assessments.getByAnalysis(analysisId);
  });
}
