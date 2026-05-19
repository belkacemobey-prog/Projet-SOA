const { startGrpcServer } = require('./grpc-server');
const { startConsumer } = require('./kafka/consumer');

async function start() {
  await startConsumer();
  startGrpcServer();
}
start().catch(console.error);