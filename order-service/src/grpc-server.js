const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('./db/database');
const { publishOrderCreated } = require('./kafka/producer');

const PROTO_PATH = path.join(__dirname, '../../proto/order.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const orderProto = grpc.loadPackageDefinition(packageDef).order;

const orderService = {
  CreateOrder: async (call, callback) => {
    try {
      const req = call.request;
      const user_id = req.user_id ?? req.userId;
      const items = (req.items || []).map((i) => ({
        product_id: i.product_id ?? i.productId,
        quantity: i.quantity,
        price: i.price
      }));
      if (!user_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'user_id est requis' });
      }
      console.log('📦 [Order] CreateOrder reçu — user_id:', user_id, '| articles:', items.length);
      const id = uuidv4();
      const total = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
      
      db.prepare('INSERT INTO orders (id, user_id, total, status) VALUES (?, ?, ?, ?)')
        .run(id, user_id, total, 'pending');
      
      const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
      for (const item of items) insertItem.run(id, item.product_id, item.quantity, item.price);
      
      const order = { id, user_id, items, total, status: 'pending', created_at: new Date().toISOString() };
      await publishOrderCreated(order);
      callback(null, order);
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
  GetOrder: (call, callback) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(call.request.id);
    if (!order) return callback({ code: grpc.status.NOT_FOUND, message: 'Commande introuvable' });
    const items = db.prepare('SELECT product_id, quantity, price FROM order_items WHERE order_id = ?').all(call.request.id);
    callback(null, { ...order, items });
  },
  ListOrders: (call, callback) => {
    const user_id = call.request.user_id ?? call.request.userId;
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ?').all(user_id);
    const result = orders.map(o => ({
      ...o,
      items: db.prepare('SELECT product_id, quantity, price FROM order_items WHERE order_id = ?').all(o.id)
    }));
    callback(null, { orders: result });
  },
  UpdateOrderStatus: (call, callback) => {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(call.request.status, call.request.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(call.request.id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(call.request.id);
    callback(null, { ...order, items });
  }
};

function startGrpcServer() {
  const server = new grpc.Server();
  server.addService(orderProto.OrderService.service, orderService);
  server.bindAsync('0.0.0.0:50053', grpc.ServerCredentials.createInsecure(), () => {
    console.log('✅ Order gRPC Server sur le port 50053');
  });
}

module.exports = { startGrpcServer };