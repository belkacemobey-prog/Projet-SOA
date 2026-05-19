# Guide détaillé — Tests gRPC dans Postman

**Projet :** Marketplace SOA  
**Prérequis :** microservices démarrés **avant** Postman

| Service | Terminal | Port gRPC | Fichier proto |
|---------|----------|-----------|---------------|
| Product | `product-service` → `node src/index.js` | **50051** | `proto/product.proto` |
| User | `user-service` → `node src/index.js` | **50052** | `proto/user.proto` |
| Order | `order-service` → `node src/index.js` | **50053** | `proto/order.proto` |

---

## Partie A — Product Service (port 50051)

### A1. Créer la requête gRPC

1. Ouvrir **Postman** (application desktop, version récente).
2. Cliquer **New** (bouton en haut à gauche ou `Ctrl+N`).
3. Choisir l’onglet **gRPC** (pas HTTP, pas GraphQL).
4. Une nouvelle requête gRPC s’ouvre.

### A2. Configurer l’URL du serveur

1. Dans le champ **Server URL** (en haut), saisir exactement :

   ```
   localhost:50051
   ```

2. **Ne pas** mettre `http://` ni `https://` (gRPC n’utilise pas HTTP classique).

3. Vérifier que **product-service** tourne et affiche dans le terminal :

   ```
   ✅ Product gRPC Server sur le port 50051
   ```

### A3. Importer le fichier `.proto`

1. Sous l’URL, cliquer **Select method** ou **Method selector** (selon version).
2. Cliquer **Import a .proto file** (ou **Import** → **Proto file**).
3. Naviguer vers votre projet :

   ```
   C:\Users\KACEM11PRO\Desktop\Project-SOA\proto\product.proto
   ```

4. Valider **Open** / **Import**.

5. Postman charge le service. Dans la liste des méthodes, vous devez voir par exemple :

   ```
   product.ProductService / ListProducts
   product.ProductService / GetProduct
   product.ProductService / CreateProduct
   ...
   ```

> Si les méthodes n’apparaissent pas : réimporter `product.proto` ou redémarrer Postman.

### A4. Test 1 — `ListProducts`

1. Sélectionner la méthode : **`product.ProductService` → `ListProducts`**.

2. Dans la zone **Message** (corps de la requête, format JSON), mettre un objet vide :

   ```json
   {}
   ```

   (`ListProductsRequest` peut être vide ; `limit` et `offset` sont optionnels.)

3. Cliquer **Invoke** (bouton bleu).

4. **Résultat attendu** (panneau de droite, onglet Response) :
   - Statut **OK**
   - Liste de produits (`id`, `name`, `price`, `stock`, etc.)

5. **Sauvegarder la réponse comme exemple** :
   - En bas de la réponse, cliquer **Save Response**.
   - Choisir **Save as example**.
   - Nom : `OK - ListProducts`.
   - **Save**.

6. **Sauvegarder dans la collection** :
   - Cliquer **Save** (en haut à droite de la requête).
   - **Save to collection** → choisir **Marketplace SOA**.
   - Créer un dossier **gRPC** s’il n’existe pas.
   - Sous-dossier **Product (50051)**.
   - Nom de la requête : `ListProducts`.
   - **Save**.

### A5. Test 2 — `GetProduct`

1. **New** → **gRPC** (ou dupliquer la requête précédente : clic droit → **Duplicate**).

2. URL : `localhost:50051`

3. Importer à nouveau `product.proto` si nécessaire.

4. Méthode : **`GetProduct`**.

5. Message :

   ```json
   {
     "id": "1"
   }
   ```

6. **Invoke** → vous devez recevoir le produit iPhone (ou erreur si id inexistant).

7. **Save Response** → **Save as example** → nom : `OK - GetProduct id 1`.

8. **Save** → collection **Marketplace SOA** → **gRPC → Product (50051)** → nom : `GetProduct`.

### A6. Test 3 — `CreateProduct` (optionnel)

1. Méthode : **`CreateProduct`**.

2. Message :

   ```json
   {
     "name": "Casque Bluetooth",
     "description": "Audio sans fil",
     "price": 79.99,
     "stock": 25,
     "category": "electronics"
   }
   ```

3. **Invoke** → réponse avec un nouveau `id` (UUID).

4. Sauvegarder exemple + requête dans la collection.

---

## Partie B — User Service (port 50052)

### B1. Nouvelle requête gRPC

1. **New** → **gRPC**.

2. URL :

   ```
   localhost:50052
   ```

3. Vérifier le terminal **user-service** :

   ```
   ✅ User gRPC Server sur le port 50052
   ```

### B2. Importer `user.proto`

1. **Import a .proto file** →

   ```
   C:\Users\KACEM11PRO\Desktop\Project-SOA\proto\user.proto
   ```

2. Méthodes visibles : `CreateUser`, `AuthenticateUser`, `GetUser`, `ListUsers`.

### B3. Test — `CreateUser`

1. Méthode : **`user.UserService` → `CreateUser`**.

2. Message :

   ```json
   {
     "email": "grpc-user@test.com",
     "password": "secret123",
     "name": "Utilisateur gRPC"
   }
   ```

3. **Invoke** → réponse avec `id`, `email`, `name`, `role`.

4. **Copier l’`id`** renvoyé : vous en aurez besoin pour **CreateOrder** (order-service).

5. **Save Response** → **Save as example** → `OK - CreateUser`.

6. **Save** → collection → **gRPC → User (50052)** → `CreateUser`.

### B4. Test — `AuthenticateUser`

Message :

```json
{
  "email": "grpc-user@test.com",
  "password": "secret123"
}
```

Réponse attendue : `success: true`, `token`, `user`.

Sauvegarder exemple + requête.

### B5. Test — `GetUser`

Message (remplacer par un vrai id) :

```json
{
  "id": "COLLER-UUID-ICI"
}
```

---

## Partie C — Order Service (port 50053)

### C1. Nouvelle requête gRPC

1. **New** → **gRPC**.

2. URL :

   ```
   localhost:50053
   ```

3. Terminal **order-service** :

   ```
   ✅ Order Kafka Producer connecté
   ✅ Order gRPC Server sur le port 50053
   ```

### C2. Importer `order.proto`

Fichier :

```
C:\Users\KACEM11PRO\Desktop\Project-SOA\proto\order.proto
```

Méthodes : `CreateOrder`, `GetOrder`, `ListOrders`, `UpdateOrderStatus`.

### C3. Test — `CreateOrder` (le plus important)

1. Méthode : **`order.OrderService` → `CreateOrder`**.

2. Message — utiliser un **`user_id` réel** (inscription REST ou `CreateUser` gRPC) :

   ```json
   {
     "user_id": "70b1ece5-1b2a-4408-ac3b-d3cfdd17c7b0",
     "items": [
       {
         "product_id": "1",
         "quantity": 2,
         "price": 1200
       },
       {
         "product_id": "3",
         "quantity": 1,
         "price": 35
       }
     ]
   }
   ```

   > Utiliser **`user_id`** et **`product_id`** en snake_case (comme dans le `.proto`).

3. **Invoke**.

4. **Réponse attendue** : `id`, `user_id`, `items`, `total` (ex. 2435), `status: "pending"`.

5. Dans le terminal **order-service**, vous devez voir :

   ```
   📦 [Order] CreateOrder reçu — user_id: ...
   📤 [Order] Kafka → topic "order-created" | order_id: ...
   ```

6. Dans le terminal **user-service** :

   ```
   📥 [User] Nouvelle commande: ...
   ```

7. **Save Response** → **Save as example** → `OK - CreateOrder`.

8. **Save** → **gRPC → Order (50053)** → `CreateOrder`.

### C4. Test — `GetOrder`

Message (id de la commande créée à l’étape précédente) :

```json
{
  "id": "UUID-DE-LA-COMMANDE"
}
```

### C5. Test — `ListOrders`

Message :

```json
{
  "user_id": "70b1ece5-1b2a-4408-ac3b-d3cfdd17c7b0"
}
```

---

## Partie D — Organiser le dossier gRPC dans la collection

Structure recommandée dans Postman :

```
Marketplace SOA
├── REST
├── GraphQL
└── gRPC
    ├── Product (50051)
    │   ├── ListProducts
    │   ├── GetProduct
    │   └── CreateProduct
    ├── User (50052)
    │   ├── CreateUser
    │   ├── AuthenticateUser
    │   └── GetUser
    └── Order (50053)
        ├── CreateOrder
        ├── GetOrder
        └── ListOrders
```

Pour déplacer une requête : glisser-déposer dans le panneau de gauche.

---

## Partie E — Vérifier les exemples sauvegardés

1. Dans la collection, cliquer sur une requête (ex. `CreateOrder`).
2. À droite du nom, une petite **flèche** ou le nombre d’**examples**.
3. Cliquer dessus → vous voyez la réponse JSON sauvegardée.
4. C’est ce que le correcteur vérifie pour « requêtes et réponses sauvegardées ».

---

## Dépannage gRPC Postman

| Problème | Solution |
|----------|----------|
| `Failed to connect` | Démarrer le bon microservice sur le bon port |
| Méthodes vides après import | Réimporter le `.proto` ; fermer/réouvrir la requête |
| `NOT_FOUND` GetProduct | Utiliser un `id` présent (`GET /api/products` en REST) |
| `user_id` NULL sur CreateOrder | Mettre `user_id` en snake_case dans le JSON ; redémarrer order-service |
| Pas de TLS / certificat | Laisser connexion **non sécurisée** (plaintext) pour localhost |
| Postman sans onglet gRPC | Mettre à jour Postman (version 10+) |

---

## Checklist livrable gRPC

- [ ] Au moins 1 requête **Product** (50051) avec exemple sauvegardé
- [ ] Au moins 1 requête **User** (50052) avec exemple sauvegardé
- [ ] Au moins 1 requête **Order** (50053), idéalement **CreateOrder**, avec exemple sauvegardé
- [ ] Toutes les requêtes dans le dossier **gRPC** de la collection
- [ ] Collection partagée (lien public ou export JSON sur GitHub)

---

*Guide gRPC Postman — Marketplace SOA — A.U. 2025-26*
