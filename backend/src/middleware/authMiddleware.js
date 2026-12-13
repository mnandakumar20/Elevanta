import jwt from "jsonwebtoken";
import User from "../models/User.js";

function sendUnauthorized(res) {
  return res.status(401).json({
    success: false,
    message: "Authentication required or token is invalid.",
  });
}

export async function protect(req, res, next) {
  const authorization = req.get("authorization");
  const match =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;

  if (!match) {
    return sendUnauthorized(res);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(500).json({
      success: false,
      message: "Authentication service is not configured.",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(match[1], jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return sendUnauthorized(res);
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.sub !== "string" ||
    !decoded.sub
  ) {
    return sendUnauthorized(res);
  }

  try {
    const user = await User.findById(decoded.sub).select("name email role isActive");
    if (!user || user.isActive === false) {
      return sendUnauthorized(res);
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to authenticate this request.",
    });
  }
}

export default protect;
