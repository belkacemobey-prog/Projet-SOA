# Installation Kafka sans Docker (Windows)

Ce projet attend un broker Kafka sur **`localhost:9092`**.

---

## 1. Installer Java

Kafka nécessite **Java 11 ou supérieur** (recommandé : **JDK 17**).

1. Télécharger : [Adoptium Temurin 17](https://adoptium.net/) ou [Oracle JDK](https://www.oracle.com/java/technologies/downloads/)
2. Installer le JDK
3. Vérifier dans PowerShell :

```powershell
java -version
```

Vous devez voir une version `17` ou `21`.

---

## 2. Télécharger Apache Kafka

1. Aller sur : https://kafka.apache.org/downloads  
2. Choisir la dernière version stable (ex. **3.7.x**)
3. Télécharger le binaire **Scala 2.13** : `kafka_2.13-3.7.0.tgz`

4. Extraire l’archive dans un dossier fixe, par exemple :

```
C:\kafka
```

Après extraction, vous devez avoir :

```
C:\kafka\bin\windows\
C:\kafka\config\kraft\
C:\kafka\libs\
...
```

> Vous pouvez extraire avec **7-Zip** ou, dans PowerShell (Windows 10+) :
> ```powershell
> tar -xzf kafka_2.13-3.7.0.tgz -C C:\
> Rename-Item C:\kafka_2.13-3.7.0 C:\kafka
> ```

---

## 3. Configurer Kafka (mode KRaft — sans ZooKeeper)

Ouvrir le fichier :

```
C:\kafka\config\kraft\server.properties
```

Vérifier ou modifier ces lignes :

```properties
process.roles=broker,controller
node.id=1
controller.quorum.voters=1@localhost:9093
listeners=PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093
advertised.listeners=PLAINTEXT://localhost:9092
listener.security.protocol.map=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
controller.listener.names=CONTROLLER
log.dirs=C:/kafka/data
```

> `advertised.listeners=PLAINTEXT://localhost:9092` est **obligatoire** pour que Node.js (KafkaJS) se connecte depuis votre machine.

---

## 4. Initialiser le stockage (une seule fois)

Dans **PowerShell** :

```powershell
cd C:\kafka

# Générer un ID de cluster
$clusterId = .\bin\windows\kafka-storage.bat random-uuid
Write-Host "Cluster ID: $clusterId"

# Formater le répertoire de données
.\bin\windows\kafka-storage.bat format -t $clusterId -c .\config\kraft\server.properties
```

Message attendu : `Formatting ...` puis succès.

---

## 5. Démarrer Kafka

**Terminal dédié** (laisser ouvert tant que vous travaillez sur le projet) :

```powershell
cd C:\kafka
.\bin\windows\kafka-server-start.bat .\config\kraft\server.properties
```

Attendre un log du type :

```
[KafkaServer id=1] started
```

---

## 6. Vérifier que le port 9092 répond

Dans un **autre** terminal PowerShell :

```powershell
Test-NetConnection localhost -Port 9092
```

`TcpTestSucceeded : True` → Kafka est prêt pour le projet.

---

## 7. (Optionnel) Créer le topic `order-created`

Kafka crée souvent le topic automatiquement à la première publication. Sinon :

```powershell
cd C:\kafka
.\bin\windows\kafka-topics.bat --create --topic order-created --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1
```

Lister les topics :

```powershell
.\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
```

---

## 8. Lancer le projet SOA

Une fois Kafka démarré, lancer les 4 services (4 terminaux) :

```powershell
cd C:\Users\KACEM11PRO\Desktop\Project-SOA\product-service
node src/index.js
```

```powershell
cd C:\Users\KACEM11PRO\Desktop\Project-SOA\user-service
node src/index.js
```

```powershell
cd C:\Users\KACEM11PRO\Desktop\Project-SOA\order-service
node src/index.js
```

```powershell
cd C:\Users\KACEM11PRO\Desktop\Project-SOA\api-gateway
node src/index.js
```

Messages attendus dans les services :

- `Order Kafka Producer connecté`
- `User Kafka Consumer démarré`
- `Product Kafka Consumer démarré`

---

## Arrêter Kafka

Dans le terminal où tourne `kafka-server-start.bat` : **Ctrl + C**.

---

## Dépannage

| Problème | Solution |
|----------|----------|
| `java` introuvable | Réinstaller le JDK et redémarrer PowerShell |
| `TcpTestSucceeded : False` | Kafka pas démarré ou mauvais `advertised.listeners` |
| `Connection refused` dans les services Node | Démarrer Kafka **avant** product / user / order |
| Erreur au `format` | Supprimer `C:\kafka\data` et refaire l’étape 4 |
| Port 9092 déjà utilisé | Arrêter l’autre processus ou changer le port dans `server.properties` **et** dans `*/src/kafka/*.js` |

---

## Ancienne méthode ZooKeeper (Kafka &lt; 3.3)

Si vous utilisez une très ancienne version avec ZooKeeper :

**Terminal 1 — ZooKeeper :**

```powershell
cd C:\kafka
.\bin\windows\zookeeper-server-start.bat .\config\zookeeper.properties
```

**Terminal 2 — Broker :**

```powershell
cd C:\kafka
.\bin\windows\kafka-server-start.bat .\config\server.properties
```

Pour ce projet, préférez **Kafka 3.x en mode KRaft** (sections 3 à 5 ci-dessus).
