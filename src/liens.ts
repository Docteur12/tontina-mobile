/**
 * Où doit s'ouvrir une adresse ? Trois réponses, pas une de plus.
 *
 *  - "interne"    : c'est notre site → on reste dans l'app.
 *  - "navigateur" : un autre site web → onglet de navigateur PAR-DESSUS l'app, avec une
 *                   croix pour revenir. C'est le cas de la page de paiement hébergée de
 *                   MyCoolPay : le site l'ouvre « dans un autre onglet » et continue de
 *                   surveiller la transaction sur la page restée derrière. Si on la
 *                   chargeait à la place du site, cette surveillance s'arrêterait et le
 *                   client ne verrait jamais sa confirmation.
 *  - "systeme"    : WhatsApp, téléphone, e-mail, SMS, réseaux sociaux → on passe la main
 *                   au téléphone, qui ouvre la bonne application.
 *
 * Fonctions pures, sans rien de React Native : `npm run test:liens` les vérifie avec Node.
 */

export type Destination = "interne" | "navigateur" | "systeme";

/** Sites qui ont leur propre application : mieux vaut l'ouvrir que les afficher dans un onglet. */
const HOTES_APPS = [
  "wa.me",
  "whatsapp.com",
  "t.me",
  "telegram.me",
  "facebook.com",
  "fb.com",
  "m.me",
  "instagram.com",
  "tiktok.com",
  "youtube.com",
  "youtu.be",
  "play.google.com",
  "apps.apple.com",
  "maps.google.com",
  "maps.app.goo.gl",
];

function decouper(url: string): { schema: string; hote: string } | null {
  // L'hôte s'arrête aussi à « \ » : les navigateurs le lisent comme « / », donc
  // « https://evil.com\@tontinamarket.com » mène chez evil.com — pas chez nous.
  const m = /^([a-z][a-z0-9+.-]*):(?:\/\/([^/\\?#]*))?/i.exec(url.trim());
  if (!m) return null;
  // L'hôte sans identifiants (« user@ ») ni port : « evil.com@tontinamarket.com » doit
  // donner « tontinamarket.com », et « tontinamarket.com:3000 » aussi.
  const hote = (m[2] ?? "").split("@").pop()!.split(":")[0].toLowerCase();
  return { schema: m[1].toLowerCase(), hote };
}

function estDans(hote: string, liste: string[]): boolean {
  return liste.some((h) => hote === h || hote.endsWith(`.${h}`));
}

/** Hôtes considérés comme « notre site » : celui de SITE_URL, avec et sans www. */
export function hotesInternes(siteUrl: string): string[] {
  const hote = decouper(siteUrl)?.hote ?? "";
  const nu = hote.replace(/^www\./, "");
  return [nu, `www.${nu}`];
}

export function destination(url: string, siteUrl: string): Destination {
  const u = decouper(url);
  if (!u) return "interne"; // adresse relative ou vide : c'est la page elle-même
  if (u.schema === "about" || u.schema === "blob" || u.schema === "data") return "interne";
  if (u.schema !== "http" && u.schema !== "https") return "systeme"; // tel:, mailto:, sms:, whatsapp:, intent:…
  if (hotesInternes(siteUrl).includes(u.hote)) return "interne";
  if (estDans(u.hote, HOTES_APPS)) return "systeme";
  return "navigateur";
}

/**
 * Traduit un lien reçu de l'extérieur (notification, lien tapé hors de l'app, QR code)
 * en adresse de notre site. Renvoie null si ce lien ne nous concerne pas : on n'ouvre
 * jamais dans l'app une adresse qui n'est pas la nôtre.
 *
 *   tontina://packs/offrir/abc      → https://tontinamarket.com/packs/offrir/abc
 *   /dashboard/orders               → https://tontinamarket.com/dashboard/orders
 *   https://tontinamarket.com/x?y=1 → inchangé
 */
export function versSite(lien: string | null | undefined, siteUrl: string, schema: string): string | null {
  if (!lien) return null;
  const brut = lien.trim();
  if (!brut) return null;
  // « // » en tête serait une adresse d'un AUTRE site (//evil.com) : refusé.
  if (brut.startsWith("/")) return brut.startsWith("//") ? null : `${siteUrl}${brut}`;
  const u = decouper(brut);
  if (!u) return null;
  if (u.schema === schema) {
    const reste = brut.slice(schema.length + 1).replace(/^\/+/, "");
    // Lien technique du build de développement (tontina://expo-development-client/…) : pas une page.
    if (reste.startsWith("expo-development-client")) return null;
    return `${siteUrl}/${reste}`;
  }
  if ((u.schema === "http" || u.schema === "https") && hotesInternes(siteUrl).includes(u.hote)) return brut;
  return null;
}
