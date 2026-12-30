// Puts the built game together as a private claude.ai test page: node tools/test-link/make.mjs <empty folder>
// (after npm run build). Publish the folder's files with index.html as the page. The page must declare the capabilities
// { motion: {}, ui: { claims: 'all' } }: motion is what lets a phone's tilt reach the game. A real web site needs none of this.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2]; if (!out) throw new Error('which folder?');
mkdirSync(out + '/assets', { recursive: true });
let html = readFileSync('dist/keira.html', 'utf8');
if (!html.includes("P='jumper.'")) throw new Error('the save script is missing: do not publish this');
const about = '<meta name="claude:search" content="Couch World, a bouncing climber game in the style of Doodle Jump. Tilt or drag to steer up through the inside of a couch, landing on sofas, forks and spoons, finding lost things and kicking odd creatures. Warm, dim, paper-label look. Test version.">';
const ask = `<script>window.COUCH_TEST = true;   /* the test starts on the settings card */</script>
<script>/* claude.ai test page only: ask once to use the phone's tilt (saying yes reloads the page) */
addEventListener('load',async()=>{try{const p=await window.claude?.use?.('permissions');if(p&&await p.state?.('motion')!=='unavailable')await p.request(['motion'])}catch(e){}})</script>`;
html = html.replace('</title>', '</title>\n' + about).replace('</head>', ask + '\n</head>');
writeFileSync(out + '/index.html', html);
for (const f of readdirSync('dist/assets')) if (!f.startsWith('workshop-')) cpSync('dist/assets/' + f, out + '/assets/' + f);
