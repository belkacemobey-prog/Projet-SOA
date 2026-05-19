# 6. Description des endpoints REST

**Projet :** Marketplace SOA — API Gateway  
**Base URL :** `http://localhost:3000/api`  
**Format :** JSON  
**Fichier source :** `api-gateway/src/rest/routes.js`

---

## En-têtes

| En-tête | Valeur |
|---------|--------|
| `Content-Type` | `application/json` (POST, PUT) |

---

## Produits

| Méthode | Endpoint | Description | Corps de requête | Réponses |
|---------|----------|-------------|-------------------|----------|
| `GET` | `/api/products` | Liste tous les produits | — | `200` — tableau de produits |
| `GET` | `/api/products/:id` | Détail d'un produit | — | `200` — objet / `404` |
| `POST` | `/api/products` | Créer un produit | Voir ci-dessous | `201` — produit créé |
| `PUT` | `/api/products/:id` | Modifier un produit | `{ "name", "price", "stock", ... }` | `200` |
| `DELETE` | `/api/products/:id` | Supprimer un produit | — | `200` |
| `GET` | `/api/products/search/:keyword` | Recherche par mot-clé | — | `200` — tableau |

**Corps POST `/api/products`**

```json
{
  "name": "iPhone 15",
  "description": "Smartphone Apple",
  "price": 1200,
  "stock": 10,
  "category": "electronics"
}
```

**Exemple**

```bash
curl http://localhost:3000/api/products
```

---

## Utilisateurs

| Méthode | Endpoint | Description | Corps de requête | Réponses |
|---------|----------|-------------|-------------------|----------|
| `POST` | `/api/users/register` | Inscription | `{ "email", "password", "name" }` | `201` / `400` |
| `POST` | `/api/users/login` | Connexion (JWT) | `{ "email", "password" }` | `200` / `401` |
| `GET` | `/api/users/:id` | Profil utilisateur | — | `200` / `404` |

**Corps POST `/api/users/register`**

```json
{
  "email": "client@example.com",
  "password": "motdepasse123",
  "name": "Jean Dupont"
}
```

**Réponse POST `/api/users/login` (200)**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "client@example.com",
    "name": "Jean Dupont",
    "role": "customer"
  }
}
```

---

## Commandes

| Méthode | Endpoint | Description | Corps de requête | Réponses |
|---------|----------|-------------|-------------------|----------|
| `POST` | `/api/orders` | Créer une commande | Voir ci-dessous | `201` |
| `GET` | `/api/orders/:id` | Détail d'une commande | — | `200` / `404` |
| `GET` | `/api/orders/user/:userId` | Commandes d'un utilisateur | — | `200` — tableau |

**Corps POST `/api/orders`**

```json
{
  "user_id": "uuid-utilisateur",
  "items": [
    {
      "product_id": "1",
      "quantity": 2,
      "price": 1200
    }
  ]
}
```

**Réponse (201)**

```json
{
  "id": "uuid-commande",
  "user_id": "uuid-utilisateur",
  "items": [
    { "product_id": "1", "quantity": 2, "price": 1200 }
  ],
  "total": 2400,
  "status": "pending",
  "created_at": "2026-05-18T12:00:00.000Z"
}
```

---

## Codes d'erreur courants

| Code | Signification |
|------|---------------|
| `400` | Données invalides (ex. email déjà utilisé) |
| `401` | Identifiants incorrects (login) |
| `404` | Ressource introuvable |
| `500` | Erreur serveur / microservice indisponible |

---

## Chaînage technique

Chaque endpoint REST appelle un client **gRPC** (`api-gateway/src/grpc-clients/index.js`) vers :

| Service | Port gRPC |
|---------|-----------|
| Product | `50051` |
| User | `50052` |
| Order | `50053` |
