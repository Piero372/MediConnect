
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, "utf8") < 32) {
    throw new Error("JWT_SECRET no configurada o demasiado corta");
}

const JWT_OPTIONS = {
    issuer: "mediconnect-api",
    audience: "mediconnect-client",
    algorithm: "HS256"
};

export function signAccessToken(user) {
    return jwt.sign(
        { role: user.role },
        JWT_SECRET,
        {
            ...JWT_OPTIONS,
            subject: user.id,
            expiresIn: "15m"
        }
    );
}

export function verifyAccessToken(token) {
    return jwt.verify(token, JWT_SECRET, {
        issuer: JWT_OPTIONS.issuer,
        audience: JWT_OPTIONS.audience,
        algorithms: ["HS256"]
    });
}
