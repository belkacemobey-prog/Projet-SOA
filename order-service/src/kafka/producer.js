const { Kafka } = require('kafkajs');
const kafka = new Kafka({ clientId: 'order-service', brokers: ['localhost:9092'] });
const producer = kafka.producer();

async function connectProducer() {
  await producer.connect();
  console.log('✅ Order Kafka Producer connecté');
}

async function publishOrderCreated(order) {
  await producer.send({
    topic: 'order-created',
    messages: [{ value: JSON.stringify(order) }]
  });
  console.log('📤 [Order] Kafka → topic "order-created" | order_id:', order.id, '| total:', order.total);
}

module.exports = { connectProducer, publishOrderCreated };
