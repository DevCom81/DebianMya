# DebianMya

Prototype communautaire non officiel d'application Muse pour Linux,
en Electron (Chromium embarqué). La première version Tauri/WebKitGTK
a été écartée après test sur Linux Mint : vidéo de l'avatar Muse
saccadée et autorisation micro refusée en silence. La version Electron
règle les deux, avatar fluide et micro natif.

Fenêtre muse.ai dédiée, session persistante, avatar de bureau
transparent et déplaçable, clic pour ouvrir le chat, clic droit pour
quitter, icône de zone de notification, raccourci global Super+M.

## Tester

```bash
npm install
npm start
Paquet installable
bash
npm run dist
sudo apt install ./dist/debianmya-electron_0.1.0_amd64.deb
Produit un .deb et une AppImage dans dist/. Après installation,
DebianMya apparaît dans le menu des applications.

Produit communautaire non officiel, sans affiliation avec Meta.
Aucun identifiant stocké par l'application : connexion par la page
officielle muse.ai uniquement, micro et caméra autorisés seulement
depuis cette origine.
