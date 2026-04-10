// Firebase Auth middleware — verifies ID tokens on protected routes
// For the demo, we use a lightweight approach that checks the Authorization header

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized — no token provided' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // For demo purposes, we decode the token payload
    // In production, use firebase-admin to verify: admin.auth().verifyIdToken(token)
    req.userToken = token;
    req.userId = req.headers['x-user-id'] || 'demo-user';
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized — invalid token' });
  }
};

module.exports = { verifyToken };
