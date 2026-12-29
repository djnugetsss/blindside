// Fails while anything the App Store needs is still a placeholder.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const problems = [];

for (const name of ['PRIVACY_URL', 'SUPPORT_URL']) {
  if (!new RegExp(`${name}: string = 'https://[^']+'`).test(read('src/links.ts'))) problems.push(`src/links.ts: ${name} is not set`);
}
for (const file of ['site/privacy.html', 'site/support.html', 'store/listing.md']) {
  for (const found of new Set(read(file).match(/\[YOUR [A-Z ]+\]/g))) problems.push(`${file}: replace ${found}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Ready: links and contact details are filled in.');
