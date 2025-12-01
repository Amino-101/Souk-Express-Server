const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ message: "Authorization header missing or malformed" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Access token required" });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ message: "Invalid or expired token" });
      }

      if (!decoded.id) {
        return res
          .status(403)
          .json({ message: "Token payload invalid: missing user ID" });
      }

      req.user = {
        id: decoded.id,
        email: decoded.email || null,
      };

      next();
    });
  } catch (error) {
    console.error("Token authentication error:", error);
    res.status(500).json({ message: "Internal authentication error" });
  }
}

module.exports = authenticateToken;
