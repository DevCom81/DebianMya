# DebianMya, variante Electron

Prototype communautaire non officiel d'application Muse pour Linux.
Variante Electron (Chromium embarqué), à comparer avec la variante
Tauri/WebKitGTK sur deux points : la fluidité de la vidéo de l'avatar
Muse et l'autorisation micro de l'appel vocal.

## Tester

```bash
npm install
npm start
```

Critères de comparaison, dans l'ordre :
1. Avatar Muse dans la fenêtre : vidéo fluide ou saccadée ?
2. Appel vocal : le micro est-il autorisé depuis muse.ai ?
3. Session : connexion retrouvée après fermeture complète et relance ?
4. Avatar de bureau : glisser, clic pour ouvrir, clic droit pour quitter.
5. Super+M : afficher/masquer la fenêtre.

## Paquet installable

```bash
npm run dist
```

Produit un .deb et une AppImage dans `dist/`.

Produit communautaire non officiel, sans affiliation avec Meta.
Aucun identifiant stocké par l'application : connexion par la page
officielle muse.ai uniquement, micro et caméra autorisés seulement
depuis cette origine.
