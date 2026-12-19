import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getAllLessons } from './src/data/curriculum.ts';
import { validateAssignmentPayload } from './src/lib/learningBridge.ts';
import type { DawPatternPayload } from './src/types/academy.ts';
import type { BridgeInteractionState } from './src/types/learningBridge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Keep signing secret strictly server-side with random in-memory fallback for dev preview
const VERIFICATION_SECRET =
  process.env.VERIFICATION_SECRET && process.env.VERIFICATION_SECRET.length >= 16
    ? process.env.VERIFICATION_SECRET
    : crypto.randomBytes(32).toString('hex');

function signReceipt(payload: unknown): string {
  return crypto
    .createHmac('sha256', VERIFICATION_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lukulu-academy-api', timestamp: new Date().toISOString() });
  });

  // Server-authoritative practical DAW validation
  app.post('/api/submissions/validate', (req, res) => {
    const body = req.body as {
      assignmentId?: unknown;
      bpm?: unknown;
      patternPayload?: unknown;
      interactions?: unknown;
      passingScore?: unknown;
    };

    if (typeof body.assignmentId !== 'string' || !body.assignmentId || body.assignmentId.length > 100) {
      res.status(400).json({ error: 'Valid assignmentId is required.' });
      return;
    }
    const bpm = typeof body.bpm === 'number' && Number.isFinite(body.bpm)
      ? Math.max(60, Math.min(180, Math.round(body.bpm)))
      : 120;
    const payload = body.patternPayload as DawPatternPayload | undefined;
    if (!payload || !Array.isArray(payload.tracks)) {
      res.status(400).json({ error: 'Valid patternPayload with tracks array is required.' });
      return;
    }
    const passingScore = typeof body.passingScore === 'number' && body.passingScore >= 0 && body.passingScore <= 100
      ? Math.round(body.passingScore)
      : 70;
    const rawInt = (body.interactions ?? {}) as Partial<BridgeInteractionState>;
    const interactions: BridgeInteractionState = {
      hasPlayed: Boolean(rawInt.hasPlayed),
      hasSaved: Boolean(rawInt.hasSaved),
      hasExportedWav: Boolean(rawInt.hasExportedWav),
      hasAdjustedTempo: Boolean(rawInt.hasAdjustedTempo),
      hasAdjustedMixer: Boolean(rawInt.hasAdjustedMixer),
      hasAdjustedSynth: Boolean(rawInt.hasAdjustedSynth),
    };

    const report = validateAssignmentPayload(body.assignmentId, bpm, payload, interactions, passingScore);
    const verifiedAt = new Date().toISOString();
    const receiptDigest = signReceipt({
      assignmentId: report.assignmentId,
      percent: report.percent,
      passed: report.passed,
      verifiedAt,
    });

    res.json({ report, receiptDigest, verifiedAt });
  });

  // Server-authoritative quiz grading (never trusts client-supplied score/passed)
  app.post('/api/assessments/grade', (req, res) => {
    const body = req.body as { lessonId?: unknown; answers?: unknown };
    if (typeof body.lessonId !== 'string' || !body.lessonId || body.lessonId.length > 100) {
      res.status(400).json({ error: 'Valid lessonId is required.' });
      return;
    }
    const answers = (body.answers && typeof body.answers === 'object' ? body.answers : {}) as Record<
      string,
      unknown
    >;

    const lesson = getAllLessons().find((l) => l.id === body.lessonId);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    let score = 0;
    const breakdown = lesson.quiz.map((q) => {
      const picked = typeof answers[q.id] === 'number' ? answers[q.id] : -1;
      const correct = picked === q.correctIndex;
      if (correct) score += 1;
      return { questionId: q.id, correct, explanation: q.explanation };
    });

    const maxScore = Math.max(1, lesson.quiz.length);
    const percent = Math.round((score / maxScore) * 100);
    const passed = percent >= 70;
    const verifiedAt = new Date().toISOString();
    const receiptDigest = signReceipt({ lessonId: lesson.id, score, maxScore, passed, verifiedAt });

    res.json({
      lessonId: lesson.id,
      score,
      maxScore,
      percent,
      passed,
      breakdown,
      receiptDigest,
      verifiedAt,
    });
  });

  // Return 404 JSON for unknown /api routes rather than falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Clean JSON response on malformed request payloads
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  // Mount Vite middleware in dev; serve built dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndex = path.join(distPath, 'index.html');
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.endsWith(`${path.sep}index.html`)) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get(/.*/, (_req, res) => {
      if (!fs.existsSync(distIndex)) {
        res.status(503).json({ error: 'Production build not found. Run npm run build first.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lukulu Academy server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
