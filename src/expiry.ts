// Expiration des salles, sans Firebase (testée seule) : une salle s'efface 30 jours après
// sa création, par son animateur, ou par quiconque ensuite (règles de database.rules.json).

export const ROOM_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Décide, pour chaque salle de l'appareil, d'après sa date de création (null : salle disparue) :
 * `drop` à effacer de la base, `forget` à retirer de la liste de l'appareil.
 */
export function expiredRooms(createdAt: Record<string, number | null>, now: number) {
  const drop: string[] = [];
  const forget: string[] = [];
  for (const [code, at] of Object.entries(createdAt)) {
    if (at === null) forget.push(code);
    else if (at < now - ROOM_TTL_MS) {
      drop.push(code);
      forget.push(code);
    }
  }
  return { drop, forget };
}
