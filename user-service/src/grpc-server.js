const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('./db/database');

const PROTO_PATH = path.join(__dirname, '../../proto/user.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const userProto = grpc.loadPackageDefinition(packageDef).user;

const SECRET = 'mon-secret-jwt-tres-secret';

const userService = {
  GetUser: (call, callback) => {
    const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(call.request.id);
    if (!user) return callback({ code: grpc.status.NOT_FOUND, message: 'Utilisateur introuvable' });
    callback(null, user);
  },
  CreateUser: (call, callback) => {
    try {
      const { email, password, name } = call.request;
      const hashed = bcrypt.hashSync(password, 10);
      const id = uuidv4();
      db.prepare('INSERT INTO users (id, email, password, name) VALUES (?, ?, ?, ?)').run(id, email, hashed, name);
      callback(null, { id, email, name, role: 'customer' });
    } catch (err) {
      callback({ code: grpc.status.ALREADY_EXISTS, message: 'Email déjà utilisé' });
    }
  },
  ListUsers: (call, callback) => {
    const users = db.prepare('SELECT id, email, name, role FROM users').all();
    callback(null, { users });
  },
  AuthenticateUser: (call, callback) => {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(call.request.email);
    if (!user || !bcrypt.compareSync(call.request.password, user.password)) {
      return callback(null, { success: false, token: '', user: null });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '1h' });
    callback(null, { success: true, token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  }
};

function startGrpcServer() {
  const server = new grpc.Server();
  server.addService(userProto.UserService.service, userService);
  server.bindAsync('0.0.0.0:50052', grpc.ServerCredentials.createInsecure(), () => {
    console.log('✅ User gRPC Server sur le port 50052');
  });
}

module.exports = { startGrpcServer };