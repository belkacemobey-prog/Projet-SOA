# 9. Description des bases de données utilisées

**Projet :** Marketplace SOA  
**Principe :** *Database per service* — chaque microservice possède sa propre persistance.

---

## Vue d'ensemble

| Microservice | Technologie | Persistance | Fichier / emplacement |
|--------------|-------------|-------------|------------------------|
| **product-service** | RxDB 17 (mémoire) | RAM — perdu au redémarrage | Collection `products` |
| **user-service** | SQLite | Disque | `user-service/data/users.db` |
| **order-service** | SQLite | Disque | `order-service/data/orders.db` |
| **api-gateway** | — | Aucune | Stateless |

---

## 1. Product Service — RxDB

**Fichier source :** `product-service/src/db/database.js`  
**Driver :** RxDB + plugin `storage-memory`

### Caractéristiques

- Données stockées **en mémoire** uniquement
- Réinitialisation à chaque arrêt du service
- 3 produits de démonstration insérés au premier démarrage

### Collection `products`

| Champ | Type RxDB | Contraintes | Description |
|-------|-----------|-------------|-------------|
| `id` | string | PK, maxLength 100 | Identifiant |
| `name` | string | **requis** | Nom du produit |
| `description` | string | | Description |
| `price` | number | **requis** | Prix |
| `stock` | number | | Quantité en stock |
| `category` | string | | Catégorie |

### Données initiales (seed)

| id | name | price | stock | category |
|----|------|-------|-------|----------|
| `1` | iPhone 15 | 1200 | 10 | electronics |
| `2` | MacBook Pro | 2500 | 5 | electronics |
| `3` | Livre Node.js | 35 | 50 | books |

### Mise à jour via Kafka

Le stock est décrémenté par le consumer Kafka (`product-service/src/kafka/consumer.js`) à chaque événement `order-created`.

---

## 2. User Service — SQLite

**Fichier source :** `user-service/src/db/database.js`  
**Driver :** better-sqlite3  
**Fichier DB :** `user-service/data/users.db` (créé automatiquement)

### Table `users`

| Colonne | Type SQL | Contraintes | Description |
|---------|----------|-------------|-------------|
| `id` | TEXT | PRIMARY KEY | UUID v4 |
| `email` | TEXT | UNIQUE, NOT NULL | Email de connexion |
| `password` | TEXT | NOT NULL | Mot de passe hashé (bcrypt) |
| `name` | TEXT | NOT NULL | Nom affiché |
| `role` | TEXT | DEFAULT `'customer'` | Rôle utilisateur |
| `created_at` | TEXT | DEFAULT `CURRENT_TIMESTAMP` | Date création |

### Table `user_orders`

Alimentée **asynchronement** par Kafka (topic `order-created`).

| Colonne | Type SQL | Contraintes | Description |
|---------|----------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Clé interne |
| `user_id` | TEXT | NOT NULL | Référence client |
| `order_id` | TEXT | NOT NULL | Référence commande |
| `total` | REAL | NOT NULL | Montant de la commande |
| `created_at` | TEXT | DEFAULT `CURRENT_TIMESTAMP` | Horodatage |

### Script SQL de création

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'customer',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  total REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Order Service — SQLite

**Fichier source :** `order-service/src/db/database.js`  
**Driver :** better-sqlite3  
**Fichier DB :** `order-service/data/orders.db`

### Table `orders`

| Colonne | Type SQL | Contraintes | Description |
|---------|----------|-------------|-------------|
| `id` | TEXT | PRIMARY KEY | UUID commande |
| `user_id` | TEXT | NOT NULL | Client |
| `total` | REAL | NOT NULL | Montant total |
| `status` | TEXT | DEFAULT `'pending'` | Statut commande |
| `created_at` | TEXT | DEFAULT `CURRENT_TIMESTAMP` | Date |

### Table `order_items`

| Colonne | Type SQL | Contraintes | Description |
|---------|----------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Ligne |
| `order_id` | TEXT | NOT NULL, FK → `orders.id` | Commande parente |
| `product_id` | TEXT | NOT NULL | Produit commandé |
| `quantity` | INTEGER | NOT NULL | Quantité |
| `price` | REAL | NOT NULL | Prix unitaire au moment de la commande |

### Script SQL de création

```sql
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  total REAL NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
```

---

## 4. API Gateway

Aucune base de données. Le gateway :

- reçoit HTTP (REST / GraphQL),
- délègue aux microservices via gRPC,
- ne stocke pas d'état métier.

---

## Schéma relationnel (logique)

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   users     │         │    orders    │         │  products   │
│ (SQLite)    │         │  (SQLite)    │         │  (RxDB)     │
├─────────────┤         ├──────────────┤         ├─────────────┤
│ id (PK)     │◄───┐    │ id (PK)      │    ┌───►│ id (PK)     │
│ email       │    │    │ user_id      │────┘    │ name        │
│ password    │    │    │ total        │         │ stock       │
│ name        │    │    │ status       │         │ price       │
└─────────────┘    │    └──────┬───────┘         └─────────────┘
       ▲           │           │
       │           │    ┌──────▼───────┐
       │           │    │ order_items  │
       │           │    ├──────────────┤
       │           │    │ order_id(FK) │
       │           │    │ product_id   │─── (référence logique)
       │           │    │ quantity     │
       │           │    │ price        │
       │           │    └──────────────┘
       │           │
┌──────┴───────┐   │
│ user_orders  │   │  (rempli via Kafka)
├──────────────┤   │
│ user_id      │───┘
│ order_id     │
│ total        │
└──────────────┘
```

> Les services ne partagent **pas** de base commune : les liens `user_id` / `product_id` sont des identifiants logiques entre microservices.

---

## Fichiers ignorés par Git

Dans `.gitignore` :

```
*.db
data/
```

Les bases SQLite locales ne sont pas versionnées ; elles sont recréées au démarrage des services.
