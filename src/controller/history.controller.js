import { pool } from '../db.js';
import { AnalysisModel } from '../model/analysis.model.js';
import { AssessmentModel } from '../model/assessment.model.js';
import { cowParam, idParam } from './common.js';

const analyses = new AnalysisModel(pool), assessments = new AssessmentModel(pool);
export async function listAnalyses(req, res) { res.json(await analyses.listForCow(idParam(req), cowParam(req))); }
export async function listAssessments(req, res) { res.json(await assessments.listForCow(idParam(req), cowParam(req))); }
