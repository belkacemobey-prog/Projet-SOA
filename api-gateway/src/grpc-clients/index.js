const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

function loadProto(filename) {
  const def = protoLoader.loadSync(
    path.join(__dirname, '../../../proto', filename),
    { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true }
  );
  return grpc.loadPackageDefinition(def);
}

const productProto = loadProto('product.proto').product;
const userProto = loadProto('user.proto').user;
const orderProto = loadProto('order.proto').order;

const productClient = new productProto.ProductService('localhost:50051', grpc.credentials.createInsecure());
const userClient = new userProto.UserService('localhost:50052', grpc.credentials.createInsecure());
const orderClient = new orderProto.OrderService('localhost:50053', grpc.credentials.createInsecure());

function promisify(client, method) {
  return (request) => new Promise((resolve, reject) => {
    client[method](request, (err, response) => err ? reject(err) : resolve(response));
  });
}

module.exports = {
  getProduct: promisify(productClient, 'GetProduct'),
  listProducts: promisify(productClient, 'ListProducts'),
  createProduct: promisify(productClient, 'CreateProduct'),
  updateProduct: promisify(productClient, 'UpdateProduct'),
  deleteProduct: promisify(productClient, 'DeleteProduct'),
  searchProducts: promisify(productClient, 'SearchProducts'),
  getUser: promisify(userClient, 'GetUser'),
  createUser: promisify(userClient, 'CreateUser'),
  listUsers: promisify(userClient, 'ListUsers'),
  authenticateUser: promisify(userClient, 'AuthenticateUser'),
  createOrder: promisify(orderClient, 'CreateOrder'),
  getOrder: promisify(orderClient, 'GetOrder'),
  listOrders: promisify(orderClient, 'ListOrders'),
  updateOrderStatus: promisify(orderClient, 'UpdateOrderStatus')
};