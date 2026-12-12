// Règles de la section fsRooms / fsBoards : jeu des 5 carrés (dépôt agileroy/jeu-5-carres),
// qui partage ce projet Firebase. Les sections rooms et csRooms ne sont pas concernées.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error module JavaScript sans types
import { tryUpdate } from './rules-simulator.mjs';

const rulesFile = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));

const NOW = 1_800_000_000_000;
const CODE = 'ABCD';
const ANIM = 'uid-anim';
const P = ['uid-p0', 'uid-p1', 'uid-p2', 'uid-p3', 'uid-p4'];
const OBS = 'uid-obs';
const OTHER = 'uid-autre';

function piece(owner: number, shade = 'clair') {
  return { owner, x: 10, y: 10, rot: 0, flip: false, shade, z: 1 };
}

/** Base de départ : une partie en cours, une équipe de 5 et un observateur. */
function playing(status = 'playing') {
  return {
    fsRooms: {
      [CODE]: {
        facilitator: ANIM,
        createdAt: NOW,
        status,
        clock: { startedAt: NOW, pausedAt: 0, pausedTotal: 0, endedAt: 0 },
        participants: Object.fromEntries([...P, OBS].map((u) => [u, { name: u, joinedAt: NOW, online: true }])),
        teams: {
          t0: {
            seats: Object.fromEntries(P.map((u, s) => [String(s), u])),
            members: Object.fromEntries(P.map((u, s) => [u, s])),
            observers: { [OBS]: true },
          },
        },
      },
    },
    fsBoards: { [CODE]: { t0: { pieces: { '1a': piece(0), '2b': piece(1, 'fonce') } } } },
  };
}

function write(db: unknown, uid: string | null, base: string, changes: Record<string, unknown>) {
  return tryUpdate(rulesFile, db, { uid, now: NOW }, base, changes) as { ok: boolean; db: any };
}

const pieceBase = `fsBoards/${CODE}/t0/pieces`;

describe('fsRooms : salles', () => {
  it('laisse créer une salle à un code libre, puis la réserve à son animateur', () => {
    let r = write(null, ANIM, `fsRooms/${CODE}`, { facilitator: ANIM });
    expect(r.ok).toBe(true);
    r = write(r.db, ANIM, `fsRooms/${CODE}`, { createdAt: NOW, status: 'lobby' });
    expect(r.ok).toBe(true);
    expect(write(r.db, OTHER, `fsRooms/${CODE}`, { facilitator: OTHER }).ok).toBe(false);
    expect(write(r.db, OTHER, `fsRooms/${CODE}`, { status: 'playing' }).ok).toBe(false);
  });

  it('refuse un code mal formé', () => {
    expect(write(null, ANIM, 'fsRooms/abc1', { facilitator: ANIM }).ok).toBe(false);
  });

  it('laisse un participant écrire son seul nom', () => {
    const db = playing();
    expect(write(db, OTHER, `fsRooms/${CODE}/participants/${OTHER}`, { '': { name: 'Léa', joinedAt: NOW, online: true } }).ok).toBe(true);
    expect(write(db, OTHER, `fsRooms/${CODE}/participants/${P[0]}`, { name: 'Pirate' }).ok).toBe(false);
    expect(write(db, OTHER, `fsRooms/${CODE}/participants/${OTHER}`, { name: '' }).ok).toBe(false);
    expect(write(db, OTHER, `fsRooms/${CODE}/participants/${OTHER}`, { name: 'x'.repeat(25) }).ok).toBe(false);
  });

  it('réserve les équipes et le chrono à l’animateur', () => {
    const db = playing();
    expect(write(db, P[0], `fsRooms/${CODE}/teams/t0/seats`, { '0': OTHER }).ok).toBe(false);
    expect(write(db, P[0], `fsRooms/${CODE}/clock`, { pausedAt: NOW }).ok).toBe(false);
    expect(write(db, ANIM, `fsRooms/${CODE}/teams/t0`, { 'seats/0': OBS, [`members/${OBS}`]: 0 }).ok).toBe(true);
  });

  it('laisse un joueur de l’équipe déclarer la victoire une seule fois, pendant la partie', () => {
    const db = playing();
    const r = write(db, P[2], `fsRooms/${CODE}/teams/t0`, { doneMs: 125000 });
    expect(r.ok).toBe(true);
    expect(write(r.db, P[3], `fsRooms/${CODE}/teams/t0`, { doneMs: 1 }).ok).toBe(false);
    expect(write(db, OBS, `fsRooms/${CODE}/teams/t0`, { doneMs: 1 }).ok).toBe(false);
    expect(write(playing('paused'), P[2], `fsRooms/${CODE}/teams/t0`, { doneMs: 1 }).ok).toBe(false);
  });
});

describe('fsBoards : pièces', () => {
  it('laisse le propriétaire déplacer, tourner et retourner sa pièce', () => {
    expect(write(playing(), P[0], `${pieceBase}/1a`, { x: 20.5, y: 3, rot: 47.2, flip: true, z: 9 }).ok).toBe(true);
  });

  it('refuse d’agir sur la pièce d’un autre', () => {
    expect(write(playing(), P[1], `${pieceBase}/1a`, { x: 20 }).ok).toBe(false);
    expect(write(playing(), OBS, `${pieceBase}/1a`, { x: 20 }).ok).toBe(false);
  });

  it('laisse donner une pièce à un coéquipier, puis plus la reprendre', () => {
    const r = write(playing(), P[0], `${pieceBase}/1a`, { owner: 3, x: 5, y: 5 });
    expect(r.ok).toBe(true);
    expect(write(r.db, P[0], `${pieceBase}/1a`, { owner: 0 }).ok).toBe(false);
    expect(write(r.db, P[3], `${pieceBase}/1a`, { owner: 0 }).ok).toBe(true);
  });

  it('refuse un don hors de l’équipe', () => {
    expect(write(playing(), P[0], `${pieceBase}/1a`, { owner: 7 }).ok).toBe(false);
  });

  it('refuse tout déplacement pendant la pause, avant le départ et après la victoire', () => {
    expect(write(playing('paused'), P[0], `${pieceBase}/1a`, { x: 20 }).ok).toBe(false);
    expect(write(playing('lobby'), P[0], `${pieceBase}/1a`, { x: 20 }).ok).toBe(false);
    const done = write(playing(), P[2], `fsRooms/${CODE}/teams/t0`, { doneMs: 1 }).db;
    expect(write(done, P[0], `${pieceBase}/1a`, { x: 20 }).ok).toBe(false);
  });

  it('refuse de changer la teinte ou de supprimer une pièce', () => {
    expect(write(playing(), P[0], `${pieceBase}/1a`, { shade: 'fonce' }).ok).toBe(false);
    expect(write(playing(), P[0], `${pieceBase}`, { '1a': null }).ok).toBe(false);
  });

  it('réserve le tirage à l’animateur', () => {
    const pieces = { pieces: { '1a': piece(0), '1b': piece(1) } };
    expect(write(playing(), P[0], `fsBoards/${CODE}`, { t0: pieces }).ok).toBe(false);
    expect(write(playing(), ANIM, `fsBoards/${CODE}`, { t0: { pieces: { '1a': piece(0, 'fonce') } } }).ok).toBe(true);
  });
});

describe('fsBoards : événements', () => {
  const ev = { t: 1000, type: 'give', seat: 0, to: 1, piece: '1a' };

  it('laisse un joueur de l’équipe ajouter un événement, sans le modifier ensuite', () => {
    const r = write(playing(), P[0], `fsBoards/${CODE}/t0/events`, { e1: ev });
    expect(r.ok).toBe(true);
    expect(write(r.db, P[0], `fsBoards/${CODE}/t0/events`, { e1: { ...ev, t: 2 } }).ok).toBe(false);
  });

  it('refuse les événements d’un observateur ou d’un type inconnu', () => {
    expect(write(playing(), OBS, `fsBoards/${CODE}/t0/events`, { e1: ev }).ok).toBe(false);
    expect(write(playing(), P[0], `fsBoards/${CODE}/t0/events`, { e1: { ...ev, type: 'chat' } }).ok).toBe(false);
  });
});
