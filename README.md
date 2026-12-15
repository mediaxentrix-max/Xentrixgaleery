# Xentrix Galeery — Studio Xentrix Media

**Explorez · Vivez · Téléchargez !**

**Xentrix Galeery** est une application web de galerie photo évènementielle conçue pour le studio **Xentrix Media**. Inspirée des plateformes de livraison client comme Filolio, elle permet de publier, classer par sections, visualiser et télécharger des reportages photo en haute définition — **100 % en local dans le navigateur, sans serveur ni hébergement payant**.

---

## Fonctionnalités principales

- **Galeries évènementielles classées par date** : tri chronologique automatique (plus récents / plus anciens) et personnalisation de la photo d'aperçu depuis l'appareil ou depuis le lot importé.
- **Organisation par sections / catégories** : création, renommage, suppression et déplacement des photos par section ; les images restent rangées dans chaque section et se découvrent au clic.
- **Importation par lots** : glisser-déposer haute définition avec sélection directe d'une image du lot comme couverture de la galerie.
- **Visionneuse plein écran & sélection client** : navigation clavier (`←`, `→`, `Échap`), zoom, favoris et téléchargement individuel ou groupé en archive `.zip` triée par dossiers.
- **Portabilité hors-ligne (`.xentrix.json`)** : export et import complet d'un évènement pour le partager ou l'archiver sans base de données externe.

---

## Mise en ligne et référencement sur GitHub (`mediaxentrix-max/Xentrix-Galeery`)

URL du site : **`https://mediaxentrix-max.github.io/Xentrix-Galeery/`**

1. **Déploiement direct sans compilation (recommandé si vous envoyez via le navigateur)** : téléversez le contenu de `xentrix-galeery-pages-ready.zip` directement à la racine de la branche `main` et laissez **Settings → Pages → Deploy from a branch (`main` / `(root)`)**.
2. **Déploiement depuis le code source complet** : poussez tout le dépôt sur `main` puis choisissez dans **Settings → Pages** soit **GitHub Actions** (`.github/workflows/deploy.yml`), soit **Deploy from a branch (`main` / `docs`)** grâce au dossier `docs/` déjà compilé.
3. Pour optimiser le référencement sur GitHub, ajoutez dans **About → Topics** du dépôt :
   `photography`, `photo-gallery`, `event-photography`, `xentrix-media`, `react`, `typescript`, `vite`, `offline-first`, `github-pages`.

---

## Développement local

```bash
npm install
npm run dev
```

Pour générer la version de production statique dans `dist/` :

```bash
npm run build
```
