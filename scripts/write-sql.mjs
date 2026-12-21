/* Writes db/schema.sql from lib/schema.js (for pasting into the Neon SQL editor). */
import fs from 'node:fs';
import { SCHEMA } from '../lib/schema.js';
fs.writeFileSync('db/schema.sql', '-- Cafe website tables. Safe to run more than once.\n-- Generated from lib/schema.js\n\n' + SCHEMA.map((s) => s.replace(/\n    /g, '\n  ') + ';').join('\n\n') + '\n');
console.log('Wrote db/schema.sql');
