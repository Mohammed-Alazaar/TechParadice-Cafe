/* Creates the database tables and the starting menu.  Usage:  npm run db:setup */
import './env.mjs';
import { migrate } from '../lib/content.js';
import { close } from '../lib/db.js';

const r = await migrate();
console.log(r.seeded ? 'Tables created and starting menu added.' : 'Tables are up to date. Existing data was kept.');
await close();
