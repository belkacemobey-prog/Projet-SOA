const { startGrpcServer } = require('./grpc-server');
const { startConsumer } = require('./kafka/consumer');
const { getDB } = require('./db/database');

async function start() {
  await getDB();
  await startConsumer();
  startGrpcServer();
}
start().catch(console.error);