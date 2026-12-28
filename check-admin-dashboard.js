const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const checks = [
  ['administrator guard checks an active role and explicit publications.manage permission', /role_key = 'administrator'[\s\S]*permission_key = 'publications\.manage'[\s\S]*expires_at IS NULL OR ur\.expires_at > now\(\)/.test(read('apps/api/src/modules/auth/admin.guard.ts'))],
  ['all publication admin routes require JWT and AdministratorGuard', (read('apps/api/src/modules/publications/publications.controller.ts').match(/UseGuards\(JwtAuthGuard,AdministratorGuard\)/g) || []).length >= 4],
  ['database pool requires DATABASE_URL and verifies TLS by default', /DATABASE_URL is required/.test(read('apps/api/src/common/database.module.ts')) && /rejectUnauthorized: true/.test(read('apps/api/src/common/database.module.ts'))],
  ['health readiness performs a real database query', /SELECT 1/.test(read('apps/api/src/common/health.controller.ts'))],
  ['publication and cover upload sizes are enforced server-side', /input\.sizeBytes>maxBytes/.test(read('apps/api/src/modules/publications/publications.service.ts'))],
  ['signed upload URL is constructed with its token exactly once', /object\/upload\/sign[\s\S]*encodeURIComponent\(data\.token\)/.test(read('apps/api/src/modules/publications/publications.service.ts')) && !/meta\.uploadUrl\+\(meta\.uploadUrl\.includes/.test(fs.readFileSync(path.resolve(root, '../../01_Web_PWA/Global_Directory_Expanded_Platform/PATHFINDER_Integrated/admin.html'), 'utf8'))],
  ['admin browser source contains no database or service-role credentials', !/SUPABASE_SERVICE_ROLE_KEY|DATABASE_URL|service_role/i.test(fs.readFileSync(path.resolve(root, '../../01_Web_PWA/Global_Directory_Expanded_Platform/PATHFINDER_Integrated/admin.html'), 'utf8'))],
  ['paid non-NGN titles cannot be published before gateway support exists', /input\.publish&&!free&&currency!=='NGN'/.test(read('apps/api/src/modules/publications/publications.service.ts'))],
  ['sales totals are grouped by currency', /GROUP BY currency/.test(read('apps/api/src/modules/publications/publications.service.ts'))],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
console.log(`Admin dashboard checks: ${checks.length - failed}/${checks.length} passed`);
process.exit(failed ? 1 : 0);
