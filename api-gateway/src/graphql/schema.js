const gql = String.raw;
const g = require('../grpc-clients');

const typeDefs = gql`
  type Product { id: ID!, name: String!, description: String, price: Float!, stock: Int!, category: String }
  type User { id: ID!, email: String!, name: String!, role: String }
  type OrderItem { product_id: String!, quantity: Int!, price: Float!, product: Product }
  type Order { id: ID!, user_id: String!, items: [OrderItem!]!, total: Float!, status: String!, created_at: String, user: User }
  
  type Query {
    products: [Product!]!
    product(id: ID!): Product
    searchProducts(keyword: String!): [Product!]!
    user(id: ID!): User
    order(id: ID!): Order
    userOrders(userId: ID!): [Order!]!
  }
  
  type Mutation {
    createProduct(name: String!, description: String, price: Float!, stock: Int!, category: String): Product
    createUser(email: String!, password: String!, name: String!): User
    createOrder(user_id: String!, items: [OrderItemInput!]!): Order
  }
  
  input OrderItemInput { product_id: String!, quantity: Int!, price: Float! }
`;

const resolvers = {
  Query: {
    products: async () => (await g.listProducts({})).products,
    product: async (_, { id }) => await g.getProduct({ id }),
    searchProducts: async (_, { keyword }) => (await g.searchProducts({ keyword })).products,
    user: async (_, { id }) => await g.getUser({ id }),
    order: async (_, { id }) => await g.getOrder({ id }),
    userOrders: async (_, { userId }) => (await g.listOrders({ user_id: userId })).orders
  },
  Mutation: {
    createProduct: async (_, args) => await g.createProduct(args),
    createUser: async (_, args) => await g.createUser(args),
    createOrder: async (_, args) => await g.createOrder(args)
  },
  Order: { user: async (parent) => await g.getUser({ id: parent.user_id }) },
  OrderItem: { product: async (parent) => await g.getProduct({ id: parent.product_id }) }
};

module.exports = { typeDefs, resolvers };