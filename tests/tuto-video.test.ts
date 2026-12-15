import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Le bouton « Tuto vidéo » de l'accueil pointe vers une vidéo publiée avec le site, avec son aperçu et ses sous-titres.
describe('tuto vidéo', () => {
  it('a sa vidéo, son aperçu et ses sous-titres, et son script est chargé', () => {
    const home = readFileSync(new URL('../src/ui/Home.tsx', import.meta.url), 'utf8');
    const m = home.match(/data-tuto="([^"]+)"/);
    expect(m).toBeTruthy();
    for (const ext of ['mp4', 'jpg', 'vtt']) expect(existsSync(new URL(`../public/${m![1]}.${ext}`, import.meta.url))).toBe(true);
    expect(readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')).toMatch(/tuto-video\.js/);
  });
});
