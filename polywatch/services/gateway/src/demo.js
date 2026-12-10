// Loads 3 hours of fake history so charts work immediately (offline friendly).
import fs from 'node:fs';
import { db } from './db.js';
import { config } from './config.js';

db.exec(fs.readFileSync(config.demoPath, 'utf8'));
const { c } = db.prepare('SELECT COUNT(*) AS c FROM checks').get();
console.log(`demo history loaded. total checks in db: ${c}`);
