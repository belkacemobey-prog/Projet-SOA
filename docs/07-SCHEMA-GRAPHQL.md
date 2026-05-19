# 7. Description du schéma GraphQL

**Projet :** Marketplace SOA — API Gateway  
**Endpoint :** `http://localhost:3000/graphql`  
**Méthode HTTP :** `POST`  
**Fichier source :** `api-gateway/src/graphql/schema.js`

---

## Types GraphQL

### `Product`

| Champ | Type | Obligatoire | Description |
|-------|------|-------------|-------------|
| `id` | `ID!` | oui | Identifiant produit |
| `name` | `String!` | oui | Nom |
| `description` | `String` | non | Description |
| `price` | `Float!` | oui | Prix |
| `stock` | `Int!` | oui | Stock disponible |
| `category` | `String` | non | Catégorie |

### `User`

| Champ | Type | Obligatoire | Description |
|-------|------|-------------|-------------|
| `id` | `ID!` | oui | Identifiant utilisateur |
| `email` | `String!` | oui | Email |
| `name` | `String!` | oui | Nom complet |
| `role` | `String` | non | Rôle (`customer`, etc.) |

### `OrderItem`

| Champ | Type | Obligatoire | Description |
|-------|------|-------------|-------------|
| `product_id` | `String!` | oui | ID produit |
| `quantity` | `Int!` | oui | Quantité commandée |
| `price` | `Float!` | oui | Prix unitaire |
| `product` | `Product` | non | **Résolu** via gRPC Product |

### `Order`

| Champ | Type | Obligatoire | Description |
|-------|------|-------------|-------------|
| `id` | `ID!` | oui | Identifiant commande |
| `user_id` | `String!` | oui | ID client |
| `items` | `[OrderItem!]!` | oui | Lignes de commande |
| `total` | `Float!` | oui | Montant total |
| `status` | `String!` | oui | Statut (`pending`, etc.) |
| `created_at` | `String` | non | Date de création |
| `user` | `User` | non | **Résolu** via gRPC User |

---

## Input

### `OrderItemInput`

```graphql
input OrderItemInput {
  product_id: String!
  quantity: Int!
  price: Float!
}
```

---

## Queries

| Query | Arguments | Retour | Description |
|-------|-----------|--------|-------------|
| `products` | — | `[Product!]!` | Liste tous les produits |
| `product` | `id: ID!` | `Product` | Un produit par ID |
| `searchProducts` | `keyword: String!` | `[Product!]!` | Recherche produits |
| `user` | `id: ID!` | `User` | Un utilisateur par ID |
| `order` | `id: ID!` | `Order` | Une commande par ID |
| `userOrders` | `userId: ID!` | `[Order!]!` | Commandes d'un utilisateur |

---

## Mutations

| Mutation | Arguments | Retour | Description |
|----------|-----------|--------|-------------|
| `createProduct` | `name: String!`, `description: String`, `price: Float!`, `stock: Int!`, `category: String` | `Product` | Créer un produit |
| `createUser` | `email: String!`, `password: String!`, `name: String!` | `User` | Inscrire un utilisateur |
| `createOrder` | `user_id: String!`, `items: [OrderItemInput!]!` | `Order` | Créer une commande |

---

## Résolveurs de champs (relations)

| Type parent | Champ | Source gRPC |
|-------------|-------|-------------|
| `Order` | `user` | `GetUser(user_id)` |
| `OrderItem` | `product` | `GetProduct(product_id)` |

---

## Schéma SDL complet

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
  product: Product
}

type Order {
  id: ID!
  user_id: String!
  items: [OrderItem!]!
  total: Float!
  status: String!
  created_at: String
  user: User
}

type Query {
  products: [Product!]!
  product(id: ID!): Product
  searchProducts(keyword: String!): [Product!]!
  user(id: ID!): User
  order(id: ID!): Order
  userOrders(userId: ID!): [Order!]!
}

type Mutation {
  createProduct(
    name: String!
    description: String
    price: Float!
    stock: Int!
    category: String
  ): Product
  createUser(email: String!, password: String!, name: String!): User
  createOrder(user_id: String!, items: [OrderItemInput!]!): Order
}

input OrderItemInput {
  product_id: String!
  quantity: Int!
  price: Float!
}
```

---

## Exemples de requêtes

### Liste des produits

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

### Commande avec utilisateur et produits

```graphql
query {
  order(id: "COMMANDE_ID") {
    id
    total
    status
    user {
      name
      email
    }
    items {
      quantity
      price
      product {
        name
      }
    }
  }
}
```

### Créer une commande

```graphql
mutation {
  createOrder(
    user_id: "USER_ID"
    items: [{ product_id: "1", quantity: 1, price: 1200 }]
  ) {
    id
    total
    status
    created_at
  }
}
```

---

## Corps HTTP (POST)

```json
{
  "query": "query { products { id name price } }"
}
```

En-tête : `Content-Type: application/json`
