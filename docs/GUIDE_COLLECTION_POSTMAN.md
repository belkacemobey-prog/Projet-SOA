# Guide — Collection Postman publique (REST, GraphQL, gRPC)

**Projet :** Marketplace SOA — A.U. 2025-26

Ce guide explique comment créer une **collection Postman** avec requêtes et réponses sauvegardées, puis la **publier** (lien public / workspace).

Fichiers fournis dans le projet :

- `postman/Marketplace-SOA.postman_collection.json` — collection à importer
- `postman/Marketplace-SOA.postman_environment.json` — variables (`baseUrl`, `userId`, etc.)

---

## Étape 0 — Prérequis

1. Installer [Postman](https://www.postman.com/downloads/) (application desktop recommandée).
2. Démarrer **Kafka** + les 4 services (product, user, order, api-gateway).
3. Créer un compte Postman gratuit : https://www.postman.com/

---

## Étape 1 — Importer la collection et l’environnement

1. Ouvrir Postman.
2. Cliquer **Import** (en haut à gauche).
3. Glisser-déposer ou sélectionner :
   - `postman/Marketplace-SOA.postman_collection.json`
   - `postman/Marketplace-SOA.postman_environment.json`
4. Cliquer **Import**.

5. En haut à droite, choisir l’environnement **Marketplace SOA - Local**.

---

## Étape 2 — Exécuter les requêtes REST et sauvegarder les réponses

### Ordre recommandé

| # | Requête dans la collection | Action |
|---|---------------------------|--------|
| 1 | `REST → Produits → Liste produits` | Send |
| 2 | `REST → Utilisateurs → Inscription` | Send → copie automatique de `userId` |
| 3 | `REST → Utilisateurs → Login` | Send |
| 4 | `REST → Commandes → Créer commande` | Send → copie automatique de `orderId` |
| 5 | `REST → Commandes → Détail commande` | Send |
| 6 | Autres requêtes REST | Send |

### Sauvegarder une réponse comme exemple (obligatoire pour le livrable)

Après chaque **Send** réussi :

1. Sous l’onglet **Body** de la réponse, cliquer **Save Response**.
2. Choisir **Save as example**.
3. Donner un nom clair, ex. : `201 - produits liste OK`, `201 - commande créée`.
4. Répéter pour **chaque** requête importante (au minimum une requête par catégorie REST).

Les exemples apparaissent dans la liste de la requête (petite flèche à côté du nom).

---

## Étape 3 — Tester GraphQL et sauvegarder les réponses

1. Ouvrir le dossier **GraphQL** dans la collection.
2. Exécuter **Query - Liste produits** → Send.
3. **Save Response** → **Save as example**.
4. Exécuter **Mutation - Créer commande** (vérifier que `userId` est rempli dans les variables GraphQL ou l’environnement).
5. Sauvegarder l’exemple de réponse.

> Utiliser `http://localhost:3000/graphql` — pas Apollo Studio en ligne.

---

## Étape 4 — Tester gRPC dans Postman

**Guide détaillé (captures pas à pas, corps JSON, sauvegarde) :**

👉 **[`GUIDE_POSTMAN_GRPC.md`](GUIDE_POSTMAN_GRPC.md)**

Résumé des ports :

| Service | URL gRPC | Fichier proto |
|---------|----------|---------------|
| Product | `localhost:50051` | `proto/product.proto` |
| User | `localhost:50052` | `proto/user.proto` |
| Order | `localhost:50053` | `proto/order.proto` |

Pour chaque test : **Invoke** → **Save Response** → **Save as example** → **Save** dans la collection dossier **gRPC**.

---

## Étape 5 — Compléter les variables d’environnement

Après **Inscription** et **Créer commande**, vérifier dans **Environments** :

| Variable | Exemple |
|----------|---------|
| `baseUrl` | `http://localhost:3000` |
| `userId` | UUID renvoyé par register |
| `orderId` | UUID renvoyé par create order |
| `productId` | `1` |

Les scripts de test de la collection remplissent `userId` et `orderId` automatiquement si les requêtes renvoient 201.

---

## Étape 6 — Créer un workspace Postman

1. Dans Postman, menu **Workspaces** → **Create Workspace**.
2. Nom : `Marketplace-SOA-SOA-2025` (ou le nom de votre groupe).
3. Visibilité : **Team** ou **Public** (selon consigne du professeur).
4. Déplacer ou dupliquer la collection dans ce workspace.

---

## Étape 7 — Publier la collection (lien public)

### Option A — Lien public de la collection (recommandé)

1. Ouvrir la collection **Marketplace SOA**.
2. Cliquer **⋯** (trois points) → **Share collection**.
3. Onglet **Via JSON link** ou **Share publicly** (selon version Postman).
4. Activer **Allow access to collection** / rendre la collection publique.
5. Copier le **lien** fourni par Postman.

Ce lien permet d’importer ou de consulter la collection sans compte (selon paramètres).

### Option B — Workspace public + lien d’invitation

1. Workspace → **Settings** → visibilité **Public**.
2. **Share** → copier le lien du workspace.
3. Les correcteurs voient toutes les collections du workspace.

### Option C — Export JSON dans GitHub (souvent accepté)

1. Collection → **⋯** → **Export**.
2. Format **Collection v2.1**.
3. Commiter le fichier dans GitHub : `postman/Marketplace-SOA.postman_collection.json`.
4. Dans le README, indiquer : « Importer ce fichier dans Postman ».

Pour le livrable « lien workspace », combiner **Option A ou B** + **Option C**.

---

## Étape 8 — Vérifier le livrable avant remise

Checklist :

- [ ] Toutes les requêtes REST du projet sont dans la collection
- [ ] Au moins 2 requêtes GraphQL (query + mutation) avec exemples sauvegardés
- [ ] Au moins 3 appels gRPC (product, user, order) avec exemples sauvegardés
- [ ] Environnement **Local** avec `baseUrl` correct
- [ ] Lien public ou workspace public copié dans le README / rapport
- [ ] Capture d’écran ou mention des codes HTTP (200, 201, 404…)

---

## Étape 9 — Texte à mettre dans le README (exemple)

```markdown
## Tests Postman

- Collection : `postman/Marketplace-SOA.postman_collection.json`
- Environnement : `postman/Marketplace-SOA.postman_environment.json`
- Lien public : https://www.postman.com/XXXX/workspace/XXXX/collection/XXXX

Importer les deux fichiers JSON dans Postman, sélectionner l'environnement Local,
démarrer les microservices puis exécuter le dossier REST → GraphQL → gRPC.
```

---

## Dépannage

| Problème | Solution |
|----------|----------|
| `Failed to fetch` GraphQL | Utiliser Postman POST sur `/graphql`, pas Apollo Studio |
| `user_id` NULL sur commande | Redémarrer order-service ; vérifier body JSON |
| gRPC unavailable | Démarrer le microservice sur le bon port |
| Variables vides | Exécuter d’abord **Inscription** puis **Créer commande** |

---

*Guide livrable — SOA et Microservices — Dr. Salah Gontara — A.U. 2025-26*
