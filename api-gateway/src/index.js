const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('apollo-server-express');
const { ApolloServerPluginLandingPageGraphQLPlayground } = require('apollo-server-core');
const restRoutes = require('./rest/routes');
const { typeDefs, resolvers } = require('./graphql/schema');

const corsOptions = {
  origin: [
    'http://localhost:3000',
    'https://studio.apollographql.com',
    'https://studio-ui-deployments.apollographql.com'
  ],
  credentials: true
};

async function start() {
  const app = express();
  app.use(cors(corsOptions));
  // JSON uniquement sur /api — pas global (sinon GraphQL : "stream is not readable" avec Express 5)
  app.use('/api', express.json(), restRoutes);
  
  app.get('/', (req, res) => res.json({
    message: '🛒 Marketplace API Gateway',
    endpoints: { rest: '/api/products, /api/users, /api/orders', graphql: '/graphql' }
  }));
  
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: true,
    plugins: [ApolloServerPluginLandingPageGraphQLPlayground()]
  });
  await apolloServer.start();
  apolloServer.applyMiddleware({ app, path: '/graphql' });
  
  app.listen(3000, () => {
    console.log('✅ API Gateway sur http://localhost:3000');
    console.log('   REST    → http://localhost:3000/api');
    console.log('   GraphQL → http://localhost:3000/graphql (Playground dans le navigateur)');
  });
}
start().catch(console.error);
