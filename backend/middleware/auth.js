const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authenticate = async (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res
        .status(401)
        .json({ message: "Access denied. No token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Invalid token." });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token." });
  }
};

const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Access denied. Insufficient permissions." });
    }
    next();
  };
};

const adminOnly = authorize(["admin"]);
const cashierOnly = authorize(["cashier"]);
const adminOrCashier = authorize(["admin", "cashier"]);
const waiterOrCashierOrAdmin = authorize(["admin", "cashier", "waiter"]);
const adminOrManager = authorize(["admin", "manager"]);

module.exports = {
  authenticate,
  authorize,
  adminOnly,
  adminOrCashier,
  adminOrManager,
  cashierOnly,
  waiterOrCashierOrAdmin,
};
