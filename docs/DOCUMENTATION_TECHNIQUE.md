# Documentation technique — Marketplace SOA

**Projet :** Plateforme Marketplace en microservices  
**Cours :** SOA et Microservices — Dr. Salah Gontara — A.U. 2025-26

---

## Table des matières

1. [Vue d'ensemble](#1-vue-densemble)
2. [Architecture et composants](#2-architecture-et-composants)
3. [Communication gRPC](#3-communication-grpc)
4. [Schéma d'architecture](#4-schéma-darchitecture)
5. [Fichiers Protocol Buffers (.proto)](#5-fichiers-protocol-buffers-proto)
6. [API REST](#6-api-rest)
7. [API GraphQL](#7-api-graphql)
8. [Kafka — topics et événements](#8-kafka--topics-et-événements)
9. [Bases de données](#9-bases-de-données)
10. [Flux métier : création d'une commande](#10-flux-métier--création-dune-commande)
11. [Ports et configuration](#11-ports-et-configuration)

---

## 1. Vue d'ensemble

Le système suit une architecture **microservices** avec un **API Gateway** comme unique point d'entrée HTTP pour les clients. Les services métier (**Product**, **User**, **Order**) exposent des API **gRPC** et ne sont pas accessibles directement depuis le navigateur.

La **découplage temporel** entre la création de commande et les actions secondaires (historique utilisateur, mise à jour du stock) est assurée par **Apache Kafka** via le topic `order-created`.

### Objectifs fonctionnels

- Gestion du catalogue produits (CRUD, recherche)
- Inscription et authentification utilisateurs (JWT)
- Création et consultation de commandes
- Réaction asynchrone : enregistrement côté user + diminution du stock produit

---

## 2. Architecture et composants

| Service | Rôle | Port | Protocole entrée | Persistance |
|---------|------|------|------------------|-------------|
| **api-gateway** | Agrégation REST + GraphQL, routage vers gRPC | 3000 | HTTP | Aucune |
| **product-service** | Catalogue produits | 50051 | gRPC | RxDB (mémoire) |
| **user-service** | Utilisateurs, authentification | 50052 | gRPC | SQLite |
| **order-service** | Commandes | 50053 | gRPC | SQLite |
| **Kafka** | Bus d'événements | 9092 | TCP | Logs / topics |

---

## 3. Communication gRPC

L'API Gateway charge les fichiers `.proto` depuis `proto/` et instancie des clients gRPC :

| Client | Adresse | Service protobuf |
|--------|---------|------------------|
| Product | `localhost:50051` | `product.ProductService` |
| User | `localhost:50052` | `user.UserService` |
| Order | `localhost:50053` | `order.OrderService` |

### Méthodes gRPC exposées

**ProductService**

| RPC | Description |
|-----|-------------|
| `GetProduct` | Produit par ID |
| `ListProducts` | Liste paginée (limit/offset) |
| `CreateProduct` | Création |
| `UpdateProduct` | Mise à jour |
| `DeleteProduct` | Suppression |
| `SearchProducts` | Recherche par mot-clé |

**UserService**

| RPC | Description |
|-----|-------------|
| `GetUser` | Utilisateur par ID |
| `CreateUser` | Inscription (mot de passe hashé) |
| `ListUsers` | Liste des utilisateurs |
| `AuthenticateUser` | Login → JWT |

**OrderService**

| RPC | Description |
|-----|-------------|
| `CreateOrder` | Crée commande + publie événement Kafka |
| `GetOrder` | Commande par ID |
| `ListOrders` | Commandes d'un utilisateur |
| `UpdateOrderStatus` | Change le statut |

---

## 4. Schéma d'architecture

### Diagramme de contexte

```mermaid
flowchart TB
    Client[Client HTTP<br/>Navigateur / Postman]

    subgraph Gateway["Couche présentation"]
        AG[API Gateway<br/>:3000<br/>REST + GraphQL]
    end

    subgraph Services["Couche microservices gRPC"]
        PS[Product Service<br/>:50051]
        US[User Service<br/>:50052]
        OS[Order Service<br/>:50053]
    end

    subgraph Messaging["Messagerie"]
        K[(Kafka<br/>:9092)]
    end

    subgraph Data["Persistance"]
        RxDB[(RxDB mémoire<br/>produits)]
        SQLiteU[(SQLite<br/>users.db)]
        SQLiteO[(SQLite<br/>orders.db)]
    end

    Client -->|HTTP| AG
    AG -->|gRPC| PS
    AG -->|gRPC| US
    AG -->|gRPC| OS
    OS -->|publish order-created| K
    K -->|consume user-group| US
    K -->|consume product-group| PS
    PS --> RxDB
    US --> SQLiteU
    OS --> SQLiteO
```

### Diagramme de séquence — création de commande

```mermaid
sequenceDiagram
    participant C as Client
    participant G as API Gateway
    participant O as Order Service
    participant K as Kafka
    participant U as User Service
    participant P as Product Service

    C->>G: POST /api/orders
    G->>O: gRPC CreateOrder
    O->>O: INSERT orders + order_items
    O->>K: publish order-created
    O-->>G: Order
    G-->>C: 201 JSON

    K->>U: order-created
    U->>U: INSERT user_orders

    K->>P: order-created
    P->>P: patch stock produits
```

---

## 5. Fichiers Protocol Buffers (.proto)

Emplacement : **`proto/`**

| Fichier | Package | Service |
|---------|---------|---------|
| `product.proto` | `product` | `ProductService` |
| `user.proto` | `user` | `UserService` |
| `order.proto` | `order` | `OrderService` |

### product.proto — extrait

```protobuf
service ProductService {
  rpc GetProduct (GetProductRequest) returns (Product);
  rpc ListProducts (ListProductsRequest) returns (ListProductsResponse);
  rpc CreateProduct (CreateProductRequest) returns (Product);
  rpc UpdateProduct (UpdateProductRequest) returns (Product);
  rpc DeleteProduct (DeleteProductRequest) returns (DeleteProductResponse);
  rpc SearchProducts (SearchRequest) returns (ListProductsResponse);
}

message Product {
  string id = 1;
  string name = 2;
  string description = 3;
  double price = 4;
  int32 stock = 5;
  string category = 6;
}
```

### user.proto — extrait

```protobuf
service UserService {
  rpc GetUser (GetUserRequest) returns (User);
  rpc CreateUser (CreateUserRequest) returns (User);
  rpc ListUsers (Empty) returns (ListUsersResponse);
  rpc AuthenticateUser (AuthRequest) returns (AuthResponse);
}

message AuthResponse {
  bool success = 1;
  string token = 2;
  User user = 3;
}
```

### order.proto — extrait

```protobuf
service OrderService {
  rpc CreateOrder (CreateOrderRequest) returns (Order);
  rpc GetOrder (GetOrderRequest) returns (Order);
  rpc ListOrders (ListOrdersRequest) returns (ListOrdersResponse);
  rpc UpdateOrderStatus (UpdateStatusRequest) returns (Order);
}

message OrderItem {
  string product_id = 1;
  int32 quantity = 2;
  double price = 3;
}
```

Les fichiers complets sont versionnés dans le dépôt : `proto/product.proto`, `proto/user.proto`, `proto/order.proto`.

---

## 6. API REST

> **Fichier dédié (livraison) :** [`06-ENDPOINTS-REST.md`](06-ENDPOINTS-REST.md)

**Base URL :** `http://localhost:3000/api`  
**Format :** JSON  
**En-tête :** `Content-Type: application/json` pour les requêtes POST/PUT

### Produits

| Méthode | Endpoint | Description | Corps (exemple) | Réponses |
|---------|----------|-------------|-----------------|----------|
| `GET` | `/products` | Liste tous les produits | — | `200` tableau |
| `GET` | `/products/:id` | Détail produit | — | `200` objet / `404` |
| `POST` | `/products` | Créer un produit | `{ "name", "description", "price", "stock", "category" }` | `201` |
| `PUT` | `/products/:id` | Modifier | `{ "name", "price", "stock", ... }` | `200` |
| `DELETE` | `/products/:id` | Supprimer | — | `200` |
| `GET` | `/products/search/:keyword` | Recherche | — | `200` tableau |

### Utilisateurs

| Méthode | Endpoint | Description | Corps (exemple) | Réponses |
|---------|----------|-------------|-----------------|----------|
| `POST` | `/users/register` | Inscription | `{ "email", "password", "name" }` | `201` / `400` |
| `POST` | `/users/login` | Authentification | `{ "email", "password" }` | `200` `{ success, token, user }` / `401` |
| `GET` | `/users/:id` | Profil utilisateur | — | `200` / `404` |

### Commandes

| Méthode | Endpoint | Description | Corps (exemple) | Réponses |
|---------|----------|-------------|-----------------|----------|
| `POST` | `/orders` | Créer une commande | Voir ci-dessous | `201` |
| `GET` | `/orders/:id` | Détail commande | — | `200` / `404` |
| `GET` | `/orders/user/:userId` | Commandes d'un client | — | `200` tableau |

**Exemple — création de commande**

```http
POST /api/orders
Content-Type: application/json

{
  "user_id": "uuid-utilisateur",
  "items": [
    { "product_id": "1", "quantity": 2, "price": 1200 }
  ]
}
```

**Réponse (201)**

```json
{
  "id": "uuid-commande",
  "user_id": "uuid-utilisateur",
  "items": [{ "product_id": "1", "quantity": 2, "price": 1200 }],
  "total": 2400,
  "status": "pending",
  "created_at": "2026-05-18T12:00:00.000Z"
}
```

---

## 7. API GraphQL

> **Fichier dédié (livraison) :** [`07-SCHEMA-GRAPHQL.md`](07-SCHEMA-GRAPHQL.md)

**Endpoint :** `http://localhost:3000/graphql`  
**Méthode :** `POST` (Apollo Server Express)  
**Introspection :** activée via le schéma Apollo

### Types

```graphql
type Product {
  id: ID!
  name: String!
  description: String
  price: Float!
  stock: Int!
  category: String
}

type User {
  id: ID!
  email: String!
  name: String!
  role: String
}

type OrderItem {
  product_id: String!
  quantity: Int!
  price: Float!
  product: Product    # résolu via gRPC Product
}

type Order {
  id: ID!
  user_id: String!
  items: [OrderItem!]!
  total: Float!
  status: String!
  created_at: String
  user: User           # résolu via gRPC User
}
```

### Queries

| Champ | Arguments | Description |
|-------|-----------|-------------|
| `products` | — | Liste des produits |
| `product` | `id: ID!` | Un produit |
| `searchProducts` | `keyword: String!` | Recherche |
| `user` | `id: ID!` | Un utilisateur |
| `order` | `id: ID!` | Une commande |
| `userOrders` | `userId: ID!` | Commandes d'un utilisateur |

### Mutations

| Champ | Arguments | Description |
|-------|-----------|-------------|
| `createProduct` | `name`, `description`, `price`, `stock`, `category` | Nouveau produit |
| `createUser` | `email`, `password`, `name` | Inscription |
| `createOrder` | `user_id`, `items: [OrderItemInput!]!` | Nouvelle commande |

### Input

```graphql
input OrderItemInput {
  product_id: String!
  quantity: Int!
  price: Float!
}
```

### Exemples

**Query — produits**

```graphql
query {
  products {
    id
    name
    price
    stock
    category
  }
}
```

**Query — commande avec relations**

```graphql
query {
  order(id: "COMMANDE_ID") {
    id
    total
    status
    user { name email }
    items {
      quantity
      price
      product { name }
    }
  }
}
```

**Mutation — commande**

```graphql
mutation {
  createOrder(
    user_id: "USER_ID"
    items: [{ product_id: "1", quantity: 1, price: 1200 }]
  ) {
    id
    total
    status
  }
}
```

---

## 8. Kafka — topics et événements

> **Fichier dédié (livraison) :** [`08-KAFKA-TOPICS.md`](08-KAFKA-TOPICS.md)

### Configuration broker

| Paramètre | Valeur |
|-----------|--------|
| Broker | `localhost:9092` |
| Client library | KafkaJS 2.x |

### Topic : `order-created`

| Propriété | Valeur |
|-----------|--------|
| **Producteur** | `order-service` (`order-service/src/kafka/producer.js`) |
| **Consommateurs** | `user-service` (group `user-group`), `product-service` (group `product-group`) |
| **Déclencheur** | Après `CreateOrder` réussi (insertion SQLite) |
| **Format** | JSON (UTF-8) dans `message.value` |

### Payload de l'événement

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

### Traitement par les consumers

| Service | Group ID | Action |
|---------|----------|--------|
| **user-service** | `user-group` | `INSERT` dans `user_orders` (`user_id`, `order_id`, `total`) |
| **product-service** | `product-group` | Pour chaque ligne : `stock = stock - quantity` dans RxDB |

### Schéma logique des flux

```
order-service  ──publish──►  order-created  ──consume──►  user-service
                                      │
                                      └──consume──►  product-service
```

---

## 9. Bases de données

> **Fichier dédié (livraison) :** [`09-BASES-DE-DONNEES.md`](09-BASES-DE-DONNEES.md)

Chaque microservice possède sa **propre base** (principe *database per service*).

### 9.1 Product Service — RxDB (mémoire)

| Propriété | Détail |
|-----------|--------|
| Moteur | RxDB 17 + `storage-memory` |
| Fichier | Données en RAM (non persistées après arrêt) |
| Collection | `products` |

**Schéma document**

| Champ | Type | Contraintes |
|-------|------|-------------|
| `id` | string | clé primaire |
| `name` | string | requis |
| `description` | string | |
| `price` | number | requis |
| `stock` | number | |
| `category` | string | |

**Données de démo** (au premier démarrage) : iPhone 15, MacBook Pro, Livre Node.js.

### 9.2 User Service — SQLite

| Propriété | Détail |
|-----------|--------|
| Fichier | `user-service/data/users.db` |
| Driver | better-sqlite3 |

**Table `users`**

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | TEXT PK | UUID |
| `email` | TEXT UNIQUE | |
| `password` | TEXT | Hash bcrypt |
| `name` | TEXT | |
| `role` | TEXT | Défaut `customer` |
| `created_at` | TEXT | Horodatage |

**Table `user_orders`** (alimentée par Kafka)

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | INTEGER PK | Auto-incrément |
| `user_id` | TEXT | |
| `order_id` | TEXT | |
| `total` | REAL | |
| `created_at` | TEXT | |

### 9.3 Order Service — SQLite

| Propriété | Détail |
|-----------|--------|
| Fichier | `order-service/data/orders.db` |
| Driver | better-sqlite3 |

**Table `orders`**

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | TEXT PK | UUID |
| `user_id` | TEXT | |
| `total` | REAL | |
| `status` | TEXT | ex. `pending` |
| `created_at` | TEXT | |

**Table `order_items`**

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | INTEGER PK | |
| `order_id` | TEXT FK | → `orders.id` |
| `product_id` | TEXT | |
| `quantity` | INTEGER | |
| `price` | REAL | Prix unitaire au moment de la commande |

### 9.4 API Gateway

Aucune base de données : couche stateless de routage et d'agrégation.

---

## 10. Flux métier — création d'une commande

1. Le client envoie `POST /api/orders` ou mutation GraphQL `createOrder`.
2. L'API Gateway appelle `OrderService.CreateOrder` en gRPC.
3. Le order-service calcule le `total`, insère `orders` et `order_items` dans SQLite.
4. Le producer Kafka publie sur `order-created`.
5. Le user-service consomme l'événement et trace la commande dans `user_orders`.
6. Le product-service consomme l'événement et décrémente le `stock` de chaque produit concerné.

---

## 11. Ports et configuration

| Composant | Port | Variable / fichier |
|-----------|------|-------------------|
| API Gateway HTTP | 3000 | `api-gateway/src/index.js` |
| Product gRPC | 50051 | `product-service/src/grpc-server.js` |
| User gRPC | 50052 | `user-service/src/grpc-server.js` |
| Order gRPC | 50053 | `order-service/src/grpc-server.js` |
| Kafka | 9092 | `*/src/kafka/*.js` → `brokers: ['localhost:9092']` |
| JWT secret | — | `user-service/src/grpc-server.js` (à externaliser en production) |

### Installation Kafka (sans Docker)

Procédure complète Windows (Java, téléchargement Apache Kafka, KRaft, démarrage, dépannage) :

**[`docs/INSTALLATION_KAFKA.md`](INSTALLATION_KAFKA.md)**

---

## Sécurité (notes pour la production)

- Externaliser le secret JWT et les credentials Kafka
- Ajouter HTTPS devant l'API Gateway
- Valider et autoriser les requêtes (token JWT sur routes protégées)
- Remplacer RxDB mémoire par un stockage persistant pour les produits

---

*Document généré pour la livraison académique — SOA et Microservices — A.U. 2025-26*
