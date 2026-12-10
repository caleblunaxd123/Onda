/* global __dirname */
/** Inserts the GoatCounter tags into the SPA export HTML. Constants come from src/analytics-config.ts. */
const fs = require('node:fs');
const path = require('node:path');
const config = fs.readFileSync(path.resolve(__dirname, '../src/analytics-config.ts'), 'utf8');
const grab = (name) => {
  const match = config.match(new RegExp(`export const ${name} = '([^']+)'`));
  if (!match) throw new Error(`Missing ${name} in analytics-config.ts`);
  return match[1];
};
const code = grab('GOATCOUNTER_CODE');
const script = grab('GOATCOUNTER_SCRIPT');
const endpoint = `https://${code}.goatcounter.com/count`;
const htmlPath = path.resolve(__dirname, '../dist/index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
if (html.includes('data-goatcounter')) {
  console.log('GoatCounter snippet already present in dist/index.html.');
} else {
  const snippet = `<script>window.goatcounter={no_onload:true,no_events:true};</script>\n<script async src="${script}" data-goatcounter="${endpoint}"></script>\n`;
  if (!html.includes('</head>')) throw new Error('dist/index.html has no </head> to inject into.');
  fs.writeFileSync(htmlPath, html.replace('</head>', `${snippet}</head>`));
  console.log(`GoatCounter snippet injected into dist/index.html (${code}).`);
}
