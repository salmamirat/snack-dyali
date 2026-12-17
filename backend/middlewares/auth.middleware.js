const jwt = require("jsonwebtoken");

// Protects write routes: the mobile app sends the JWT it received at login
// in the "Authorization: Bearer <token>" header.
const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Token manquant, connectez-vous." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: "Token invalide ou expiré." });
  }
};

module.exports = authMiddleware;
