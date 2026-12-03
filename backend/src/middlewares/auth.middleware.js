
import { verifyAccessToken } from "../config/jwt.js";
import { prisma } from "../config/prisma.js";

export async function authenticateToken(req, res, next) {
    const authorization = req.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            ok: false,
            message: "Token de autenticación requerido"
        });
    }

    const token = authorization.slice(7).trim();

    let payload;

    try {
        payload = verifyAccessToken(token);

        if (typeof payload === "string" || !payload.sub) {
            throw new Error("Token inválido");
        }

    } catch {
        return res.status(401).json({
            ok: false,
            message: "Token inválido o expirado"
        });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: payload.sub },

            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                isActive: true
            }
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                ok: false,
                message: "Usuario no autorizado"
            });
        }

        req.authUser = user;

        next();

    } catch (error) {
        console.error("Error verificando usuario:", error);

        return res.status(503).json({
            ok: false,
            message: "No se pudo verificar la sesión"
        });
    }
}

export function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.authUser) {
            return res.status(401).json({
                ok: false,
                message: "Autenticación requerida"
            });
        }

        if (!allowedRoles.includes(req.authUser.role)) {
            return res.status(403).json({
                ok: false,
                message: "No tienes permisos para acceder"
            });
        }

        next();
    };
}
