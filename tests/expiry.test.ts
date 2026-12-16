// Expiration des salles des trois jeux de ce projet Firebase (rooms, csRooms, fsRooms + fsBoards) :
// une salle s'efface par son animateur, ou par quiconque 30 jours après sa création.
// Aucune règle ne permet de lister les salles : le ménage se fait salle par salle.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { expiredRooms, ROOM_TTL_MS } from '../src/expiry';
// @ts-expect-error module JavaScript sans types
import { tryUpdate } from './rules-simulator.mjs';

const rulesFile = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));

const NOW = 1_800_000_000_000;
const OLD = NOW - ROOM_TTL_MS - 1;
const RECENT = NOW - ROOM_TTL_MS + 60_000;
const ANIM = 'uid-anim';
const OTHER = 'uid-autre';

const db = (createdAt: number) => ({
  rooms: { ABCDEF: { facilitator: ANIM, createdAt, players: { p1: { name: 'Léa', station: null, joinedAt: createdAt } } } },
  csRooms: { ABCD12: { facilitator: ANIM, createdAt, players: { p1: { name: 'Léa', joinedAt: createdAt } } } },
  fsRooms: { ABCD: { facilitator: ANIM, createdAt, status: 'lobby' } },
  fsBoards: { ABCD: { t0: { pieces: { '1a': { owner: 0, x: 1, y: 1, rot: 0, flip: false, shade: 'clair', z: 1 } } } } },
});

const del = (uid: string | null, createdAt: number, changes: Record<string, null>) =>
  tryUpdate(rulesFile, db(createdAt), { uid, now: NOW }, '', changes).ok;

describe('suppression d’une salle entière', () => {
  for (const top of ['rooms/ABCDEF', 'csRooms/ABCD12', 'fsRooms/ABCD']) {
    it(`${top} : l’animateur peut l’effacer à tout moment`, () => {
      expect(del(ANIM, RECENT, { [top]: null })).toBe(true);
    });
    it(`${top} : un autre ne peut pas l’effacer avant 30 jours`, () => {
      expect(del(OTHER, RECENT, { [top]: null })).toBe(false);
    });
    it(`${top} : n’importe qui peut l’effacer après 30 jours`, () => {
      expect(del(OTHER, OLD, { [top]: null })).toBe(true);
    });
    it(`${top} : sans connexion, jamais`, () => {
      expect(del(null, OLD, { [top]: null })).toBe(false);
    });
  }

  it('casse-têtes : la salle et ses tables s’effacent ensemble après 30 jours', () => {
    expect(del(OTHER, OLD, { 'fsRooms/ABCD': null, 'fsBoards/ABCD': null })).toBe(true);
    expect(del(OTHER, RECENT, { 'fsBoards/ABCD': null })).toBe(false);
  });

  it('la règle de suppression n’ouvre aucune autre écriture', () => {
    const write = (uid: string, path: string, value: unknown) =>
      tryUpdate(rulesFile, db(OLD), { uid, now: NOW }, '', { [path]: value }).ok;
    expect(write(OTHER, 'rooms/ABCDEF/facilitator', OTHER)).toBe(false);
    expect(write(OTHER, 'csRooms/ABCD12', { facilitator: OTHER, createdAt: NOW })).toBe(false);
    expect(write(OTHER, 'fsRooms/ABCD/status', 'playing')).toBe(false);
  });

  it('aucune collection n’est lisible en entier', () => {
    for (const top of ['rooms', 'csRooms', 'fsRooms', 'fsBoards']) {
      expect(rulesFile.rules[top]['.read']).toBeUndefined();
    }
  });
});

describe('expiredRooms (ménage de l’appareil de l’animateur)', () => {
  it('efface les salles de plus de 30 jours et oublie les salles disparues', () => {
    expect(expiredRooms({ AAAAAA: OLD, BBBBBB: RECENT, CCCCCC: null }, NOW)).toEqual({
      drop: ['AAAAAA'],
      forget: ['AAAAAA', 'CCCCCC'],
    });
  });
  it('rien à faire pour des salles récentes', () => {
    expect(expiredRooms({ AAAAAA: RECENT }, NOW)).toEqual({ drop: [], forget: [] });
  });
});
