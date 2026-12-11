const jwt = require('jsonwebtoken');
const { User } = require('./models');

// Checks the login token before protected routes
module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization.split(' ')[1];
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user) throw new Error();
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
};
