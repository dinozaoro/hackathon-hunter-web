// Limitation simple des tentatives de connexion : 5 échecs par IP sur 15 minutes.
//
// shortcut: le compteur vit en mémoire dans une seule instance du serveur.
// En serverless (Vercel), chaque instance a son propre compteur et il est
// perdu au redémarrage : la protection est donc partielle. Pour une limite
// fiable, utiliser un stockage partagé (ex. Redis via le Marketplace Vercel).

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

// IP -> dates (en ms) des échecs récents.
const failures = new Map<string, number[]>();

/** Échecs encore dans la fenêtre de 15 minutes pour cette IP. */
function recentFailures(ip: string, now: number): number[] {
  const recent = (failures.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length) failures.set(ip, recent);
  else failures.delete(ip);
  return recent;
}

/** Nombre de secondes à attendre si l'IP est bloquée, sinon 0. */
export function retryAfterSeconds(ip: string, now = Date.now()): number {
  const recent = recentFailures(ip, now);
  if (recent.length < MAX_FAILURES) return 0;
  return Math.ceil((recent[0] + WINDOW_MS - now) / 1000);
}

/** Enregistre un échec de connexion pour cette IP. */
export function recordFailure(ip: string, now = Date.now()): void {
  failures.set(ip, [...recentFailures(ip, now), now]);
}

/** Efface les échecs d'une IP après une connexion réussie. */
export function resetFailures(ip: string): void {
  failures.delete(ip);
}
