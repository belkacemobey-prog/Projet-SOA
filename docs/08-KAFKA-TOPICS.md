# 8. Description des topics Kafka

**Projet :** Marketplace SOA  
**Broker :** `localhost:9092`  
**Bibliothèque :** KafkaJS 2.x

---

## Configuration globale

| Paramètre | Valeur | Fichiers |
|-----------|--------|----------|
| Broker | `localhost:9092` | `*/src/kafka/*.js` |
| Sérialisation message | JSON (UTF-8) | `message.value` |

---

## Topic : `order-created`

### Informations générales

| Propriété | Valeur |
|-----------|--------|
| **Nom du topic** | `order-created` |
| **Type** | Événement métier (event-driven) |
| **Producteur** | `order-service` |
| **Fichier producteur** | `order-service/src/kafka/producer.js` |
| **Déclencheur** | Après création réussie d'une commande (`CreateOrder` gRPC) |
| **Création du topic** | Automatique à la première publication, ou manuelle via `kafka-topics.bat` |

### Consommateurs

| Service | Group ID | Fichier | Rôle |
|---------|----------|---------|------|
| `user-service` | `user-group` | `user-service/src/kafka/consumer.js` | Historique commandes par utilisateur |
| `product-service` | `product-group` | `product-service/src/kafka/consumer.js` | Mise à jour du stock |

---

## Format du message (payload JSON)

Publié par `order-service` après insertion en base :

```json
{
  "id": "uuid-commande",
  "user_id": "uuid-utilisateur",
  "items": [
    {
      "product_id": "1",
      "quantity": 2,
      "price": 1200
    }
  ],
  "total": 2400,
  "status": "pending",
  "created_at": "2026-05-18T12:00:00.000Z"
}
```

| Champ | Type | Description |
|-------|------|-------------|
| `id` | string | UUID de la commande |
| `user_id` | string | UUID du client |
| `items` | array | Lignes commandées |
| `items[].product_id` | string | Référence produit |
| `items[].quantity` | number | Quantité |
| `items[].price` | number | Prix unitaire figé |
| `total` | number | Somme `quantity × price` |
| `status` | string | Ex. `pending` |
| `created_at` | string | ISO 8601 |

---

## Traitement côté consumers

### user-service (`user-group`)

À réception de `order-created` :

```sql
INSERT INTO user_orders (user_id, order_id, total)
VALUES (?, ?, ?)
```

| Colonne remplie | Source événement |
|-----------------|------------------|
| `user_id` | `event.user_id` |
| `order_id` | `event.id` |
| `total` | `event.total` |

### product-service (`product-group`)

Pour chaque élément de `event.items` :

1. Charger le produit par `product_id`
2. Décrémenter le stock : `stock = stock - quantity`

---

## Diagramme de flux

```
┌──────────────┐     publish      ┌─────────────────┐
│ order-service│ ───────────────► │  order-created  │
└──────────────┘                  └────────┬────────┘
                                           │
                          ┌────────────────┴────────────────┐
                          ▼                                 ▼
                 ┌────────────────┐                ┌─────────────────┐
                 │  user-service  │                │ product-service │
                 │  (user-group)  │                │ (product-group) │
                 └────────────────┘                └─────────────────┘
                          │                                 │
                          ▼                                 ▼
                 table user_orders                  stock produits ↓
```

---

## Séquence (création commande → Kafka)

1. Client → `POST /api/orders` ou mutation GraphQL `createOrder`
2. `order-service` enregistre dans SQLite (`orders`, `order_items`)
3. `publishOrderCreated(order)` → topic `order-created`
4. `user-service` et `product-service` traitent l'événement en parallèle

---

## Créer le topic manuellement (optionnel)

```powershell
cd C:\kafka
.\bin\windows\kafka-topics.bat --create ^
  --topic order-created ^
  --bootstrap-server localhost:9092 ^
  --partitions 1 ^
  --replication-factor 1
```

Vérifier :

```powershell
.\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
```

---

## Fichiers source du projet

| Rôle | Chemin |
|------|--------|
| Producer | `order-service/src/kafka/producer.js` |
| Consumer User | `user-service/src/kafka/consumer.js` |
| Consumer Product | `product-service/src/kafka/consumer.js` |
