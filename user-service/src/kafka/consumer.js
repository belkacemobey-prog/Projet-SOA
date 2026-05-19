const { Kafka } = require('kafkajs');
const db = require('../db/database');

const kafka = new Kafka({ clientId: 'user-service-consumer', brokers: ['localhost:9092'] });
const consumer = kafka.consumer({ groupId: 'user-group' });

async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'order-created', fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());
      console.log('📥 [User] Nouvelle commande:', event.id);
      db.prepare('INSERT INTO user_orders (user_id, order_id, total) VALUES (?, ?, ?)')
        .run(event.user_id, event.id, event.total);
    }
  });
  console.log('✅ User Kafka Consumer démarré');
}

module.exports = { startConsumer };
