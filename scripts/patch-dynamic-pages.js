const fs = require('fs');
const path = require('path');
const pageFiles = [
  'app/(dashboard)/dashboard/page.tsx',
  'app/(dashboard)/accounts/page.tsx',
  'app/(dashboard)/clips/page.tsx',
  'app/(dashboard)/settings/page.tsx',
  'app/(dashboard)/teams/page.tsx',
  'app/(dashboard)/wallet/page.tsx',
  'app/(marketing)/campaigns/page.tsx',
  'app/(marketing)/campaigns/[id]/page.tsx',
  'app/(marketing)/leaderboard/page.tsx',
  'app/(admin)/admin/page.tsx',
  'app/(admin)/admin/campaigns/new/page.tsx',
  'app/(admin)/admin/clips/page.tsx',
  'app/(admin)/admin/payouts/page.tsx',
  'app/(admin)/admin/users/page.tsx',
];
const root = process.cwd();
let count = 0;
for (const rel of pageFiles) {
  const fullPath = path.join(root, rel);
  if (!fs.existsSync(fullPath)) {
    console.error('Missing file:', rel);
    continue;
  }
  const text = fs.readFileSync(fullPath, 'utf8');
  if (/export\s+const\s+dynamic\s*=/.test(text)) {
    console.log('exists', rel);
    continue;
  }
  fs.writeFileSync(fullPath, 'export const dynamic = "force-dynamic";\n\n' + text, 'utf8');
  console.log('patched', rel);
  count += 1;
}
console.log('total patched:', count);
