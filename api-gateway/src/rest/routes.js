const express = require('express');
const router = express.Router();
const g = require('../grpc-clients');

// PRODUCTS
router.get('/products', async (req, res) => {
  try { res.json((await g.listProducts({})).products); }
  catch (err) { res.status(500).json({ error: err.message }); }
});
router.get('/products/search/:keyword', async (req, res) => {
  try { res.json((await g.searchProducts({ keyword: req.params.keyword })).products); }
  catch (err) { res.status(500).json({ error: err.message }); }
});
router.get('/products/:id', async (req, res) => {
  try { res.json(await g.getProduct({ id: req.params.id })); }
  catch (err) { res.status(404).json({ error: err.message }); }
});
router.post('/products', async (req, res) => {
  try { res.status(201).json(await g.createProduct(req.body)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});
router.put('/products/:id', async (req, res) => {
  try { res.json(await g.updateProduct({ id: req.params.id, ...req.body })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});
router.delete('/products/:id', async (req, res) => {
  try { res.json(await g.deleteProduct({ id: req.params.id })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// USERS
router.post('/users/register', async (req, res) => {
  try { res.status(201).json(await g.createUser(req.body)); }
  catch (err) { res.status(400).json({ error: err.message }); }
});
router.post('/users/login', async (req, res) => {
  try {
    const result = await g.authenticateUser(req.body);
    if (!result.success) return res.status(401).json({ error: 'Identifiants invalides' });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.get('/users/:id', async (req, res) => {
  try { res.json(await g.getUser({ id: req.params.id })); }
  catch (err) { res.status(404).json({ error: err.message }); }
});

// ORDERS
router.post('/orders', async (req, res) => {
  try {
    const body = req.body || {};
    res.status(201).json(await g.createOrder({
      user_id: body.user_id ?? body.userId,
      items: (body.items || []).map((i) => ({
        product_id: i.product_id ?? i.productId,
        quantity: i.quantity,
        price: i.price
      }))
    }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.get('/orders/user/:userId', async (req, res) => {
  try { res.json((await g.listOrders({ user_id: req.params.userId })).orders); }
  catch (err) { res.status(500).json({ error: err.message }); }
});
router.get('/orders/:id', async (req, res) => {
  try { res.json(await g.getOrder({ id: req.params.id })); }
  catch (err) { res.status(404).json({ error: err.message }); }
});
router.put('/orders/:id/status', async (req, res) => {
  try {
    const status = req.body?.status ?? req.body?.Status;
    if (!status) return res.status(400).json({ error: 'status requis dans le body' });
    res.json(await g.updateOrderStatus({ id: req.params.id, status }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;