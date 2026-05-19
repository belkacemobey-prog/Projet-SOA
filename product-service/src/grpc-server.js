const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('./db/database');

const PROTO_PATH = path.join(__dirname, '../../proto/product.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const productProto = grpc.loadPackageDefinition(packageDef).product;

const productService = {
  GetProduct: async (call, callback) => {
    try {
      const id = call.request.id;
      if (!id) return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'id requis' });
      const db = await getDB();
      const product = await db.products.findOne(String(id)).exec();
      if (!product) return callback({ code: grpc.status.NOT_FOUND, message: 'Produit introuvable' });
      callback(null, product.toJSON());
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  },
  ListProducts: async (call, callback) => {
    try {
      const db = await getDB();
      const products = await db.products.find().exec();
      callback(null, { products: products.map(p => p.toJSON()) });
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  },
  CreateProduct: async (call, callback) => {
    try {
      const db = await getDB();
      const newProduct = { id: uuidv4(), ...call.request };
      await db.products.insert(newProduct);
      callback(null, newProduct);
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  },
  UpdateProduct: async (call, callback) => {
    try {
      const db = await getDB();
      const product = await db.products.findOne(call.request.id).exec();
      if (!product) return callback({ code: grpc.status.NOT_FOUND, message: 'Introuvable' });
      await product.patch({
        name: call.request.name || product.name,
        price: call.request.price || product.price,
        stock: call.request.stock !== undefined ? call.request.stock : product.stock
      });
      callback(null, product.toJSON());
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  },
  DeleteProduct: async (call, callback) => {
    try {
      const db = await getDB();
      const product = await db.products.findOne(call.request.id).exec();
      if (product) await product.remove();
      callback(null, { success: true });
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  },
  SearchProducts: async (call, callback) => {
    try {
      const db = await getDB();
      const all = await db.products.find().exec();
      const filtered = all.filter(p => p.name.toLowerCase().includes(call.request.keyword.toLowerCase()));
      callback(null, { products: filtered.map(p => p.toJSON()) });
    } catch (err) { callback({ code: grpc.status.INTERNAL, message: err.message }); }
  }
};

function startGrpcServer() {
  const server = new grpc.Server();
  server.addService(productProto.ProductService.service, productService);
  server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {
    console.log('✅ Product gRPC Server sur le port 50051');
  });
}

module.exports = { startGrpcServer };