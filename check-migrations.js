const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'database', 'migrations');
const files = fs.readdirSync(dir).filter(x => /^\d{4}_.+\.sql$/.test(x)).sort();
if (!files.length) throw new Error('No migration files found');
for (let i=0;i<files.length;i++) {
  const expected=String(i+1).padStart(4,'0');
  if (!files[i].startsWith(expected+'_')) throw new Error(`Migration sequence gap: expected ${expected}, got ${files[i]}`);
  const sql=fs.readFileSync(path.join(dir,files[i]),'utf8');
  if (!/CREATE|ALTER|GRANT|INSERT/.test(sql)) throw new Error(`Migration appears empty: ${files[i]}`);
}
console.log(`Migration sequence OK (${files.length}): ${files.join(', ')}`);
