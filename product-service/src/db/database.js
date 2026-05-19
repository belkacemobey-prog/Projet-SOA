const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');

const productSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    name: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    stock: { type: 'number' },
    category: { type: 'string' }
  },
  required: ['id', 'name', 'price']
};

let dbInstance = null;

async function getDB() {
  if (dbInstance) return dbInstance;
  dbInstance = await createRxDatabase({
    name: 'productsdb',
    storage: getRxStorageMemory()
  });
  await dbInstance.addCollections({ products: { schema: productSchema } });
  
  await dbInstance.products.bulkInsert([
    { id: '1', name: 'iPhone 15', description: 'Smartphone Apple', price: 1200, stock: 10, category: 'electronics' },
    { id: '2', name: 'MacBook Pro', description: 'Laptop Apple', price: 2500, stock: 5, category: 'electronics' },
    { id: '3', name: 'Livre Node.js', description: 'Apprendre Node.js', price: 35, stock: 50, category: 'books' }
  ]);
  return dbInstance;
}

module.exports = { getDB };