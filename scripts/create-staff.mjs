/* Adds a staff account from the command line, or resets its password.
 * Usage:  npm run staff -- --email you@cafe.com --name "Your Name" --role Owner --password "a-long-password" */
import './env.mjs';
import bcrypt from 'bcryptjs';
import { migrate } from '../lib/content.js';
import { q, close } from '../lib/db.js';

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.trim().split(' '); return [k, v.join(' ').replace(/^"|"$/g, '')]; }));
const { email, name = 'Owner', role = 'Owner', password } = args;
if (!email || !password || password.length < 8) { console.error('Give --email and a --password of at least 8 characters.'); process.exit(1); }
if (!['Owner', 'Manager', 'Barista'].includes(role)) { console.error('Role must be Owner, Manager or Barista.'); process.exit(1); }
await migrate();
const hash = await bcrypt.hash(password, 10);
await q(`insert into staff (name, email, role, password_hash) values ($1, $2, $3, $4)
         on conflict (email) do update set name = $2, role = $3, password_hash = $4, active = true`, [name, email.toLowerCase(), role, hash]);
console.log(`${role} account ready for ${email.toLowerCase()}.`);
await close();
