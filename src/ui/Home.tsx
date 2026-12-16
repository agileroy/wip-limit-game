import { FormEvent, useEffect, useState } from 'react';
import { createRoom, normalizeCode, roomExists, sweepMyExpiredRooms } from '../room';
import { Brand } from './common';
import { SessionPlan } from './Lobby';

export function Home({ uid, initialCode, go }: { uid: string; initialCode?: string; go: (hash: string) => void }) {
  const [code, setCode] = useState(initialCode ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Ménage discret des salles de cet appareil créées il y a plus de 30 jours.
  useEffect(() => {
    void sweepMyExpiredRooms();
  }, [uid]);

  async function join(e: FormEvent) {
    e.preventDefault();
    const c = normalizeCode(code);
    if (!c) return setError('Saisis le code donné par ton animateur.');
    setBusy(true);
    setError('');
    try {
      if (!(await roomExists(c))) setError('Cette salle n’existe pas. Vérifie le code.');
      else go(`/r/${c}`);
    } catch {
      setError('Connexion impossible. Réessaie dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    setBusy(true);
    setError('');
    try {
      const c = await createRoom(uid);
      go(`/a/${c}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Création impossible.');
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="home-top">
        <Brand subtitle="Un jeu de cuisine en équipe" />
        <a className="toolbox-link" href="https://agileroy.github.io/outils/" title="Tous les outils de la boîte à outils">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
          <span>Boîte à outils</span>
        </a>
      </div>
      <section className="hero stack">
        <h1 className="hero-title">Une cuisine, trois services, un seul objectif&nbsp;: des plats chauds.</h1>
        <p>
          Votre brigade doit envoyer un maximum de plats chauds. Mêmes cuisiniers, mêmes recettes : seules les règles de la cuisine
          changent d’un service à l’autre. À la fin, vos propres chiffres raconteront ce qui s’est passé en cuisine.
        </p>
        <p>
          <button type="button" className="tuto-btn" data-tuto="video/tuto" data-title="Tuto · Rush en cuisine" data-duration="1 min 30">
            Voir le tuto vidéo
          </button>
        </p>
      </section>
      <div className="layout">
        <div className="main">
          <form className="card stack" onSubmit={join}>
            <h2>Rejoindre une partie</h2>
            <label className="field">
              Code de la salle
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ABCD-42"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={8}
                className="mono"
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row">
              <button className="btn accent" type="submit" disabled={busy}>
                Entrer en cuisine
              </button>
            </div>
          </form>
          <section className="card stack">
            <h2>Tu animes la session&nbsp;?</h2>
            <p className="muted" style={{ margin: 0 }}>
              Crée une salle, partage le lien à l’équipe et pilote les trois services depuis la table animateur. Prévois 60 minutes, de 3 à 9
              joueurs. Tu peux compléter la brigade avec des robots pour tester seul.
            </p>
            <div className="row">
              <button className="btn" type="button" onClick={create} disabled={busy}>
                Créer une salle
              </button>
            </div>
          </section>
        </div>
        <aside className="side">
          <SessionPlan />
        </aside>
      </div>
    </main>
  );
}
