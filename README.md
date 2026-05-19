# Marketplace SOA — Projet Microservices

Plateforme e-commerce **Marketplace** implémentée en architecture **SOA / microservices** : API Gateway (REST + GraphQL), trois services métier en **gRPC**, messagerie **Kafka** et bases de données dédiées par service.

**Cours :** SOA et Microservices — Dr. Salah Gontara — A.U. 2025-26

---

## Sommaire des livrables

| # | Livrable | Emplacement |
|---|----------|-------------|
| 1 | Code source (GitHub) | Ce dépôt |
| 2 | Documentation technique | [`docs/DOCUMENTATION_TECHNIQUE.md`](docs/DOCUMENTATION_TECHNIQUE.md) |
| 3 | README | Ce fichier |
| 4 | Schéma d'architecture | [`docs/DOCUMENTATION_TECHNIQUE.md#4-schéma-darchitecture`](docs/DOCUMENTATION_TECHNIQUE.md#4-schéma-darchitecture) |
| 5 | Fichiers `.proto` | Dossier [`proto/`](proto/) |
| 6 | Endpoints REST | [`docs/06-ENDPOINTS-REST.md`](docs/06-ENDPOINTS-REST.md) |
| 7 | Schéma GraphQL | [`docs/07-SCHEMA-GRAPHQL.md`](docs/07-SCHEMA-GRAPHQL.md) |
| 8 | Topics Kafka | [`docs/08-KAFKA-TOPICS.md`](docs/08-KAFKA-TOPICS.md) |
| 9 | Bases de données | [`docs/09-BASES-DE-DONNEES.md`](docs/09-BASES-DE-DONNEES.md) |
| 10 | Installation & exécution | [Section ci-dessous](#installation-et-exécution) |
| — | Collection Postman (REST / GraphQL / gRPC) | [`docs/GUIDE_COLLECTION_POSTMAN.md`](docs/GUIDE_COLLECTION_POSTMAN.md) |

---

## Architecture (aperçu)

```
Client (navigateur / Postman)
        │
        ▼
┌───────────────────┐
│   API Gateway     │  HTTP :3000  (REST /api + GraphQL /graphql)
│   (Node.js)       │
└─────────┬─────────┘
          │ gRPC
    ┌─────┼─────┐
    ▼     ▼     ▼
 Product User Order     Ports :50051, :50052, :50053
 Service Service Service
    │           │
    │           └──► Kafka (order-created) ──► User + Product consumers
    └── RxDB (mémoire)    SQLite              SQLite
```

Schéma détaillé (Mermaid) : voir la [documentation technique](docs/DOCUMENTATION_TECHNIQUE.md#4-schéma-darchitecture).

---

## Structure du projet

```
Project-SOA/
├── api-gateway/          # Point d'entrée REST + GraphQL
├── product-service/      # Catalogue produits (gRPC + Kafka consumer)
├── user-service/         # Utilisateurs & auth JWT (gRPC + Kafka consumer)
├── order-service/        # Commandes (gRPC + Kafka producer)
├── proto/                # Contrats gRPC (Protocol Buffers)
├── docs/                 # Documentation technique
└── README.md
```

---

## Prérequis

- **Node.js** 18+ (recommandé : 20 LTS)
- **npm**
- **Apache Kafka** installé localement sur `localhost:9092` (obligatoire au démarrage des microservices)
- **Java JDK** 11+ (17 recommandé) — requis pour Kafka

---

## Installation et exécution

### 1. Cloner le dépôt

```bash
git clone https://github.com/VOTRE_UTILISATEUR/Project-SOA.git
cd Project-SOA
```

### 2. Installer les dépendances

```bash
cd api-gateway && npm install --legacy-peer-deps && cd ..
cd product-service && npm install && cd ..
cd user-service && npm install && cd ..
cd order-service && npm install && cd ..
```

> `--legacy-peer-deps` est requis pour l'API Gateway (`apollo-server-express` + Express 5).

### 3. Installer et démarrer Kafka (sans Docker)

Guide détaillé : **[`docs/INSTALLATION_KAFKA.md`](docs/INSTALLATION_KAFKA.md)**

**Résumé :**

1. Installer **Java JDK 17**
2. Télécharger **Apache Kafka** (binaire `.tgz`) et extraire dans `C:\kafka`
3. Configurer `C:\kafka\config\kraft\server.properties` (`advertised.listeners=PLAINTEXT://localhost:9092`)
4. Une fois : formater le stockage KRaft
5. Démarrer le broker :

```powershell
cd C:\kafka
.\bin\windows\kafka-server-start.bat .\config\kraft\server.properties
```

Vérification :

```powershell
Test-NetConnection localhost -Port 9092
```

`TcpTestSucceeded : True` → Kafka est prêt pour les microservices.

### 4. Démarrer les microservices (4 terminaux)

Ordre recommandé :

```bash
# Terminal 1 — Product (port gRPC 50051)
cd product-service
node src/index.js

# Terminal 2 — User (port gRPC 50052)
cd user-service
node src/index.js

# Terminal 3 — Order (port gRPC 50053)
cd order-service
node src/index.js

# Terminal 4 — API Gateway (port HTTP 3000)
cd api-gateway
node src/index.js
```

### 5. Tester l'application

| Ressource | URL |
|-----------|-----|
| Accueil API | http://localhost:3000 |
| REST | http://localhost:3000/api/... |
| GraphQL | http://localhost:3000/graphql |

Exemple REST — liste des produits :

```bash
curl http://localhost:3000/api/products
```

Exemple GraphQL :

```graphql
query {
  products { id name price stock }
}
```

---

## Collection Postman (tests + lien public)

1. Importer dans Postman :
   - `postman/Marketplace-SOA.postman_collection.json`
   - `postman/Marketplace-SOA.postman_environment.json`
2. Suivre le guide pas à pas : [`docs/GUIDE_COLLECTION_POSTMAN.md`](docs/GUIDE_COLLECTION_POSTMAN.md)
3. Après chaque test réussi : **Save Response** → **Save as example**
4. Publier : collection → **Share** → lien public (détails dans le guide)

---

## Publier sur GitHub (livraison 1)

```bash
cd Project-SOA
git init
git add .
git commit -m "Livraison SOA Marketplace — A.U. 2025-26"
git branch -M main
git remote add origin https://github.com/VOTRE_UTILISATEUR/Project-SOA.git
git push -u origin main
```

Ne pas committer de secrets (`.env`, mots de passe). Les fichiers `*.db` et `node_modules/` sont ignorés via `.gitignore`.

---

## Technologies

| Composant | Technologie |
|-----------|-------------|
| API Gateway | Node.js, Express 5, Apollo Server Express 3, GraphQL |
| Communication inter-services | gRPC + Protocol Buffers |
| Messagerie asynchrone | Apache Kafka (KafkaJS) |
| Product DB | RxDB (stockage mémoire) |
| User / Order DB | SQLite (better-sqlite3) |
| Auth | bcryptjs + JWT |

---

## Auteurs

- [Votre nom / groupe]
- Encadrant : **Dr. Salah Gontara** — SOA et Microservices — A.U. 2025-26

---

## Licence

Projet académique — usage pédagogique.
