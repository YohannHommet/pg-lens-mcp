# Gestion du Versioning et Publication

Ce guide explique comment gérer les versions de **pg-lens-mcp** et comment publier de nouvelles itérations de manière sécurisée et automatisée.

## 📌 Standard de Versioning (SemVer)

Le projet suit le [Semantic Versioning (SemVer)](https://semver.org/) sous la forme `MAJOR.MINOR.PATCH[-PRERELEASE]`.

| Type | Format | Quand l'utiliser ? |
| :--- | :--- | :--- |
| **Patch** | `0.0.x` | Corrections de bugs, changements mineurs (ex: correction d'URL). |
| **Minor** | `0.x.0` | Nouvelles fonctionnalités (ex: nouvel outil de recherche) sans rupture de compatibilité. |
| **Major** | `x.0.0` | Changements majeurs brisant la compatibilité (ex: refonte complète de l'API). |
| **Alpha** | `-alpha` | Versions de test non stables (ex: `0.1.2-alpha`). |

---

## 🚀 Workflow de Publication

Le projet utilise **GitHub Actions** pour automatiser la publication sur npm avec une preuve de provenance (SLSA).

### 1. Préparation locale
Avant de publier, assurez-vous que les tests passent et incrémentez la version.

```bash
# Pour une petite correction
npm version patch

# Pour une nouvelle fonctionnalité
npm version minor

# Pour une version de test (alpha)
npm version 0.1.2-alpha
```

Poussez ensuite les changements sur la branche principale :
```bash
git push origin main
```

### 2. Publication via GitHub (Recommandé)
Le workflow `.github/workflows/publish.yml` se déclenche lors de la création d'une **Release GitHub**.

1.  Allez sur l'onglet **Releases** de votre dépôt GitHub.
2.  Cliquez sur **"Draft a new release"**.
3.  Utilisez un tag correspondant à la version dans le `package.json` (ex: `v0.1.2-alpha`).
4.  **Important pour les versions alpha/beta** :
    - Cochez la case **"Set as a pre-release"**.
    - Le workflow publiera automatiquement avec le tag `--tag alpha` sur npm. 
    - Les utilisateurs devront installer via `npm install pg-lens-mcp@alpha`.
5.  **Pour une version stable** :
    - Ne cochez pas la case pre-release.
    - Le package sera publié comme version par défaut (`latest`).

---

## 🛠 Commandes Utiles

- **Vérifier la version actuelle** : `npm pkg get version`
- **Voir ce qui sera publié (dry run)** : `npm publish --dry-run`
- **Vérifier les tags git locaux** : `git tag`
- **Supprimer un tag local si erreur** : `git tag -d v0.1.x`

---

## ⚠️ Règles d'or
1. **Jamais deux fois la même version** : npm refusera toute publication si le numéro de version n'est pas incrémenté.
2. **Maintenir le CHANGELOG** : Il est recommandé de noter les changements majeurs dans les notes de release GitHub pour informer les utilisateurs.
3. **Tests avant tout** : Le workflow GitHub échouera si `npm run ci` ne passe pas.
