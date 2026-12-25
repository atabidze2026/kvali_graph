import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  extractEntitiesFromInput,
  generateExposureHints,
  generateIntelReport,
  GeminiApiRouteError,
  runOsintPivot,
  type OsintEntityType,
} from './server/geminiOsint.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTRACT_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

async function startServer() {
  const app = express();
  app.use('/api/osint/extract', express.json({ limit: '8mb' }));
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/osint/extract', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const mediaData = typeof req.body?.mediaData === 'string' ? req.body.mediaData.trim() : '';
      const mediaMimeType =
        typeof req.body?.mediaMimeType === 'string' ? req.body.mediaMimeType.trim().toLowerCase() : '';

      if (!rawText && !mediaData) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_INPUT',
          error: 'Please provide text or upload an image/PDF document.',
        });
        return;
      }
      if (rawText.length > 25000) {
        res.status(400).json({
          ok: false,
          code: 'INPUT_TOO_LARGE',
          error: 'Input text exceeds 25,000 characters.',
        });
        return;
      }

      if (mediaData) {
        if (!ALLOWED_EXTRACT_MIMES.has(mediaMimeType)) {
          res.status(400).json({
            ok: false,
            code: 'UNSUPPORTED_MEDIA',
            error: 'Unsupported file type. Upload PNG, JPEG, WebP, GIF, or PDF.',
          });
          return;
        }
        const approxBytes = Math.ceil((mediaData.replace(/\s+/g, '').length * 3) / 4);
        if (approxBytes > MAX_UPLOAD_BYTES) {
          res.status(400).json({
            ok: false,
            code: 'MEDIA_TOO_LARGE',
            error: 'Uploaded file exceeds the 5 MB limit.',
          });
          return;
        }
      }

      const data = await extractEntitiesFromInput({
        text: rawText || undefined,
        mediaData: mediaData || undefined,
        mediaMimeType: mediaMimeType || undefined,
      });
      res.json({ ok: true, data });
    } catch (err) {
      if (err instanceof GeminiApiRouteError) {
        res.status(err.status).json({ ok: false, code: err.code, error: err.message });
        return;
      }
      res.status(500).json({ ok: false, code: 'INTERNAL_ERROR', error: 'Extraction failed.' });
    }
  });

  app.post('/api/osint/pivot', async (req, res) => {
    try {
      const label = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
      const entityType = (typeof req.body?.entityType === 'string' ? req.body.entityType : 'evidence') as OsintEntityType;
      if (!label) {
        res.status(400).json({ ok: false, code: 'INVALID_INPUT', error: 'Entity label is required.' });
        return;
      }
      const contextLabels = Array.isArray(req.body?.contextLabels)
        ? req.body.contextLabels.filter((x: unknown): x is string => typeof x === 'string').slice(0, 15)
        : [];
      const data = await runOsintPivot({
        label: label.slice(0, 200),
        entityType,
        subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.slice(0, 200) : undefined,
        notes: typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 1000) : undefined,
        contextLabels,
      });
      res.json({ ok: true, data });
    } catch (err) {
      if (err instanceof GeminiApiRouteError) {
        res.status(err.status).json({ ok: false, code: err.code, error: err.message });
        return;
      }
      res.status(500).json({ ok: false, code: 'INTERNAL_ERROR', error: 'OSINT pivot failed.' });
    }
  });

  app.post('/api/osint/hints', async (req, res) => {
    try {
      const label = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
      const entityType = (typeof req.body?.entityType === 'string' ? req.body.entityType : 'evidence') as OsintEntityType;
      if (!label) {
        res.status(400).json({ ok: false, code: 'INVALID_INPUT', error: 'Entity label is required.' });
        return;
      }
      const data = await generateExposureHints({
        label: label.slice(0, 200),
        entityType,
        subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.slice(0, 200) : undefined,
        notes: typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 1000) : undefined,
      });
      res.json({ ok: true, data });
    } catch (err) {
      if (err instanceof GeminiApiRouteError) {
        res.status(err.status).json({ ok: false, code: err.code, error: err.message });
        return;
      }
      res.status(500).json({ ok: false, code: 'INTERNAL_ERROR', error: 'Exposure hint generation failed.' });
    }
  });

  app.post('/api/osint/report', async (req, res) => {
    try {
      const nodes = Array.isArray(req.body?.nodes) ? req.body.nodes : [];
      const edges = Array.isArray(req.body?.edges) ? req.body.edges : [];
      if (nodes.length === 0) {
        res.status(400).json({ ok: false, code: 'EMPTY_GRAPH', error: 'Add at least one entity before generating a report.' });
        return;
      }
      const data = await generateIntelReport({
        caseTitle: typeof req.body?.caseTitle === 'string' ? req.body.caseTitle.slice(0, 200) : 'Untitled Investigation',
        caseDescription: typeof req.body?.caseDescription === 'string' ? req.body.caseDescription.slice(0, 1000) : '',
        caseBrief: typeof req.body?.caseBrief === 'string' ? req.body.caseBrief.slice(0, 4000) : '',
        nodes: nodes.slice(0, 100),
        edges: edges.slice(0, 150),
      });
      res.json({ ok: true, data });
    } catch (err) {
      if (err instanceof GeminiApiRouteError) {
        res.status(err.status).json({ ok: false, code: err.code, error: err.message });
        return;
      }
      res.status(500).json({ ok: false, code: 'INTERNAL_ERROR', error: 'Report generation failed.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OSINTEL Graph listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
