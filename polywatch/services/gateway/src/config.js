import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');

export const config = {
  port: Number(process.env.PORT || 4000),
  apiKey: process.env.API_KEY || 'dev-secret-key',
  dbPath: process.env.DB_PATH || path.join(root, 'data', 'polywatch.db'),
  schemaPath: path.join(root, 'db', 'schema.sql'),
  seedPath: path.join(root, 'db', 'seed.sql'),
  demoPath: path.join(root, 'db', 'demo.sql'),
  anomalyUrl: process.env.ANOMALY_URL || 'http://localhost:8001',
  statsBin:
    process.env.STATS_BIN ||
    path.join(root, 'services', 'stats', 'target', 'release', process.platform === 'win32' ? 'polystats.exe' : 'polystats'),
  retentionDays: Number(process.env.RETENTION_DAYS || 7),
  publicDir: path.join(__dirname, '..', 'public'),
};
