const express = require('express');
const router = express.Router();

// In-memory orders store (in production → Firestore)
const orders = [];

// POST /api/orders — create new order
router.post('/', (req, res) => {
  const { userId, items, type, totalAmount, paymentMethod, address } = req.body;
  const order = {
    id: 'ORD-' + Date.now(),
    userId: userId || 'demo-user',
    items: items || [],
    type: type || 'medicine', // medicine, equipment, ambulance
    totalAmount: totalAmount || 0,
    paymentMethod: paymentMethod || 'COD',
    address: address || 'Demo Address, New Delhi',
    status: 'confirmed',
    timeline: [
      { status: 'confirmed', time: new Date().toISOString(), message: 'Order confirmed' }
    ],
    createdAt: new Date().toISOString()
  };
  orders.push(order);
  res.json({ success: true, order });
});

// GET /api/orders — list orders for a user
router.get('/', (req, res) => {
  const userId = req.query.userId || 'demo-user';
  const userOrders = orders.filter(o => o.userId === userId);
  res.json({ orders: userOrders.reverse() });
});

// GET /api/orders/:id
router.get('/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// PATCH /api/orders/:id/status — update order status
router.patch('/:id/status', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const { status, message } = req.body;
  order.status = status;
  order.timeline.push({ status, time: new Date().toISOString(), message: message || status });
  res.json({ success: true, order });
});

module.exports = router;
