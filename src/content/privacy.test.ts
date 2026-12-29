import { readFileSync } from 'fs';
import { join } from 'path';

import { PRIVACY, PRIVACY_DATE } from './privacy';

it('says the same in the app and on the web page', () => {
  const page = readFileSync(join(__dirname, '../../site/privacy.html'), 'utf8').replace(/\s+/g, ' ');
  expect(page).toContain(PRIVACY_DATE);
  for (const { title, text } of PRIVACY) {
    expect(page).toContain(`<h2>${title}</h2>`);
    expect(page).toContain(text);
  }
});
