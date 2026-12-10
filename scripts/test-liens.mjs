/**
 * Vérifie src/liens.ts — la règle « qu'est-ce qui reste dans l'app, qu'est-ce qui en sort ».
 * Une erreur ici ne se voit pas à l'écran tout de suite : c'est un paiement dont la
 * confirmation n'arrive jamais, ou un site inconnu affiché comme si c'était le nôtre.
 *
 *   npm run test:liens      (Node 24 lit le TypeScript directement)
 */
import assert from "node:assert/strict";
import { destination, versSite } from "../src/liens.ts";

const SITE = "https://tontinamarket.com";
const d = (url) => destination(url, SITE);
const v = (lien) => versSite(lien, SITE, "tontina");

// ── Ce qui reste dans l'app
assert.equal(d("https://tontinamarket.com/packs"), "interne");
assert.equal(d("https://www.tontinamarket.com/"), "interne");
assert.equal(d("https://tontinamarket.com:443/checkout?x=1#y"), "interne");
assert.equal(d("about:blank"), "interne");
assert.equal(d("blob:https://tontinamarket.com/123"), "interne");

// ── Autres sites : onglet de navigateur par-dessus (dont la page de paiement hébergée)
assert.equal(d("https://my-coolpay.com/payment/abc"), "navigateur");
assert.equal(d("https://example.org/"), "navigateur");
assert.equal(d("https://tontinamarket.com.evil.com/"), "navigateur");
assert.equal(d("https://eviltontinamarket.com/"), "navigateur");
assert.equal(d("https://tontinamarket.com@evil.com/"), "navigateur");
assert.equal(d("https://evil.com\\@tontinamarket.com/"), "navigateur");

// ── Applications du téléphone
assert.equal(d("https://wa.me/237600000000?text=Bonjour"), "systeme");
assert.equal(d("https://api.whatsapp.com/send?phone=237600000000"), "systeme");
assert.equal(d("https://www.facebook.com/tontinamarket"), "systeme");
assert.equal(d("tel:+237600000000"), "systeme");
assert.equal(d("mailto:contact@tontinamarket.com"), "systeme");
assert.equal(d("whatsapp://send?text=x"), "systeme");
assert.equal(d("sms:+237600000000"), "systeme");

// ── Liens reçus de l'extérieur → page du site (ou rien)
assert.equal(v("tontina://packs/offrir/abc"), "https://tontinamarket.com/packs/offrir/abc");
assert.equal(v("tontina:///dashboard"), "https://tontinamarket.com/dashboard");
assert.equal(v("/dashboard/orders/42"), "https://tontinamarket.com/dashboard/orders/42");
assert.equal(v("https://tontinamarket.com/acces/jeton?x=1"), "https://tontinamarket.com/acces/jeton?x=1");
assert.equal(v("https://www.tontinamarket.com/packs"), "https://www.tontinamarket.com/packs");
assert.equal(v("https://evil.com/"), null);
assert.equal(v("//evil.com/x"), null);
assert.equal(v("javascript:alert(1)"), null);
assert.equal(v("exp://192.168.1.10:8081"), null);
assert.equal(v("tontina://expo-development-client/?url=http%3A%2F%2F192.168.1.10%3A8081"), null);
assert.equal(v(""), null);
assert.equal(v(null), null);

// ── Site de test local : l'hôte interne suit SITE_URL
assert.equal(destination("http://192.168.1.10:3000/packs", "http://192.168.1.10:3000"), "interne");
assert.equal(destination("https://tontinamarket.com/", "http://192.168.1.10:3000"), "navigateur");

console.log("liens : tout est bon");
