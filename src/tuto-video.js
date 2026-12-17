// Bouton « Voir le tuto vidéo » : ouvre la vidéo de présentation dans une fenêtre, avec sous-titres.
// Usage : <button type="button" class="tuto-btn" data-tuto="video/tuto" data-title="…" data-duration="1 min 30">Voir le tuto vidéo</button>
// Attend video/tuto.mp4, video/tuto.jpg (aperçu) et video/tuto.vtt (sous-titres). Rien n'est chargé avant le clic.
// Reprend la couleur d'accent de la page (--accent) si elle existe. Fonctionne aussi pour un bouton ajouté après le chargement.

const CSS = `
.tuto-btn { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--accent, #2d50d2) 40%, transparent); background: color-mix(in srgb, var(--accent, #2d50d2) 10%, transparent);
  color: inherit; font: inherit; font-weight: 600; font-size: .92em; line-height: 1.2; }
.tuto-btn:hover { background: color-mix(in srgb, var(--accent, #2d50d2) 18%, transparent); }
.tuto-btn:focus-visible { outline: 3px solid var(--accent, #2d50d2); outline-offset: 2px; }
.tuto-btn svg { width: 18px; height: 18px; flex: none; }
.tuto-btn small { opacity: .7; font-weight: 500; }
.tuto-dialog { border: 0; padding: 0; background: transparent; width: min(1100px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); }
.tuto-dialog::backdrop { background: rgba(8, 10, 18, .78); }
.tuto-dialog figure { margin: 0; display: grid; gap: 8px; }
.tuto-dialog video { width: 100%; height: auto; aspect-ratio: 16 / 9; border-radius: 14px; clip-path: inset(0 round 14px); background: #000; display: block; }
.tuto-dialog figcaption { color: #fff; font-size: 14px; display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.tuto-dialog button { border: 0; border-radius: 999px; padding: 6px 14px; cursor: pointer; font: inherit; font-weight: 600; background: #fff; color: #111; }
`;

const style = document.createElement('style');
style.textContent = CSS;
document.head.append(style);

const PLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>';

// Boutons présents au chargement ou ajoutés plus tard (pages qui se redessinent) : décorés à la volée, clic délégué.
const decorate = (root = document) => {
  for (const btn of root.querySelectorAll?.('.tuto-btn[data-tuto]:not([data-tuto-ready])') ?? []) {
    btn.dataset.tutoReady = '1';
    if (!btn.querySelector('svg')) btn.insertAdjacentHTML('afterbegin', PLAY);
    if (btn.dataset.duration && !btn.querySelector('small')) btn.insertAdjacentHTML('beforeend', ` <small>${btn.dataset.duration}</small>`);
  }
};
decorate();
new MutationObserver(() => decorate()).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('.tuto-btn[data-tuto]');
  if (btn) { e.preventDefault(); open(btn); }
});

function open(btn) {
  const src = btn.dataset.tuto;
  const title = btn.dataset.title || 'Tuto vidéo';
  const dlg = document.createElement('dialog');
  dlg.className = 'tuto-dialog';
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<figure>
    <video controls autoplay playsinline preload="auto" poster="${src}.jpg">
      <source src="${src}.mp4" type="video/mp4">
      <track kind="captions" src="${src}.vtt" srclang="fr" label="Français">
    </video>
    <figcaption><span></span><button type="button">Fermer</button></figcaption>
  </figure>`;
  dlg.querySelector('figcaption span').textContent = title;
  document.body.append(dlg);
  const close = () => { dlg.querySelector('video').pause(); dlg.close(); };
  dlg.querySelector('button').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => { dlg.remove(); btn.focus(); });
  dlg.showModal();
}
