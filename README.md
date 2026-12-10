# Tontina Market — application App Store / Play Store

L'application est une **coque** : elle affiche `tontinamarket.com` tel quel et ajoute ce qu'un
site ne sait pas faire — notifications push, liens qui ouvrent l'app, partage natif, écran
hors-ligne. Aucune page n'est réécrite ici : une nouveauté mise en ligne sur le site est dans
l'app le jour même, sans republier. (Le prototype natif d'avril 2026, écran par écran, reste
dans l'historique git ; il a été abandonné le 10/12/2026 — voir l'en-tête de `App.tsx`.)

Expo SDK 58 · React Native 0.88 · identifiant `com.tontinamarket.app` sur les deux magasins.

## Ce qu'il y a dans le dépôt

| Fichier | Rôle |
| --- | --- |
| `App.tsx` | L'unique écran : le navigateur embarqué et tout ce qui l'entoure. |
| `src/config.ts` | Adresse du site, signature « TontinaApp/x.y.z » dans le User-Agent, couleurs. |
| `src/liens.ts` | Ce qui reste dans l'app, ce qui s'ouvre par-dessus, ce qui part vers WhatsApp/téléphone. |
| `src/push.ts` | Permission et jeton de notification. |
| `src/EcranHorsLigne.tsx` | Écran « connexion impossible » avec bouton Réessayer. |
| `app.json` | Nom, icônes, permissions, liens — la configuration des deux magasins. |
| `eas.json` | Profils de fabrication (`preview` = APK de test, `production` = magasins). |

L'autre moitié vit dans le dépôt du site : `src/lib/app-native.ts`,
`src/components/app/PontAppNative.tsx`, `src/app/api/user/push-token/route.ts`.

## Travailler dessus

```bash
npm install
npm run typecheck        # types
npm run test:liens       # règles d'ouverture des liens (Node 24)
npm run doctor           # diagnostic Expo
npx expo start           # puis scanner le QR code avec Expo Go
```

Dans Expo Go, tout marche **sauf les notifications** (Expo Go n'en reçoit plus sur Android) :
pour elles il faut un APK de test, ci-dessous.

Tester contre un site local : créer `.env.local` avec
`EXPO_PUBLIC_SITE_URL=http://<adresse-IP-du-PC>:3000`.

## Fabriquer et publier (EAS, dans le cloud — ni Mac ni Android Studio)

Une seule fois :

```bash
npx eas-cli@latest login       # compte Expo
npx eas-cli@latest init        # crée le projet, écrit son identifiant dans app.json
```

Ensuite :

```bash
npx eas-cli@latest build -p android --profile preview      # APK à installer sur son téléphone
npx eas-cli@latest build -p android --profile production   # AAB pour le Play Store
npx eas-cli@latest build -p ios --profile production       # pour TestFlight / App Store
npx eas-cli@latest submit -p android                       # envoi au Play Store
npx eas-cli@latest submit -p ios                           # envoi à App Store Connect
```

Monter `version` dans `app.json` à chaque version publiée ; le numéro de build s'incrémente seul.

## Ce qui ne se règle pas dans le code

- **Notifications Android** : projet Firebase → `google-services.json` à la racine
  (+ `"googleServicesFile": "./google-services.json"` dans `app.json` → `android`), et la clé
  de compte de service FCM V1 remise à Expo (`eas credentials`). Sans cela l'app marche, sans
  notifications.
- **Notifications iOS** : EAS crée la clé APNs lui-même au premier build, avec le compte Apple.
- **Liens `https://tontinamarket.com/…` qui ouvrent l'app** : le site doit servir
  `/.well-known/assetlinks.json` (empreinte SHA-256 de la clé de signature, lisible dans la
  Play Console) et `/.well-known/apple-app-site-association` (identifiant d'équipe Apple).
  En attendant, seuls les liens `tontina://…` et les notifications ouvrent l'app.

## Icônes

Fabriquées à partir de `public/logo-tontina.jpg` du site (1408 px), donc agrandies : nettes
sur téléphone, un peu douces en 1024 px. À remplacer par un export du logo en 2048 px ou en
vectoriel dès qu'il existe — mêmes noms de fichiers dans `assets/`.
