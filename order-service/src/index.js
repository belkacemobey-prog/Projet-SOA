const { startGrpcServer } = require('./grpc-server');
const { connectProducer } = require('./kafka/producer');

async function start() {
  await connectProducer();
  startGrpcServer();
}
start().catch(console.error);