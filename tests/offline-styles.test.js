import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('pagine autonome incorporano font e classi statiche e dinamiche', async () => {
  const [game, index] = await Promise.all(['gioco.html', 'index.html'].map(p => readFile(p, 'utf8')));
  assert.equal(game, index);
  assert.doesNotMatch(game, /(?:cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)/i);
  assert.doesNotMatch(game, /<(?:script|link)\b[^>]*(?:src|href)=["']https?:/i);
  assert.match(game, /font-family: 'Cinzel'/);
  assert.match(game, /font-family: 'Inter'/);
  assert.equal((game.match(/data:font\/woff2;base64,/g) || []).length, 9);
  for (const selector of ['.hidden {', '.flex {', '.text-sky-300 {', '.bg-amber-500\\/25 {', '.md\\:inline {', '.hover\\:border-amber-700:hover {']) {
    assert.ok(game.includes(selector), `Classe compilata assente: ${selector}`);
  }
});
