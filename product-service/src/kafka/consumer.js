const { Kafka } = require('kafkajs');
const { getDB } = require('../db/database');

const kafka = new Kafka({ clientId: 'product-service-consumer', brokers: ['localhost:9092'] });
const consumer = kafka.consumer({ groupId: 'product-group' });

async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'order-created', fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());
      console.log(`📥 [Product] Événement reçu: order-created`, event.id);
      const db = await getDB();
      for (const item of event.items) {
        const product = await db.products.findOne(item.product_id).exec();
        if (product) {
          await product.patch({ stock: product.stock - item.quantity });
          console.log(`✅ Stock de ${product.name} mis à jour: ${product.stock - item.quantity}`);
        }
      }
    }
  });
  console.log('✅ Product Kafka Consumer démarré');
}

module.exports = { startConsumer };
