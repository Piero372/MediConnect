
import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

// Comprobar el estado de la API
router.get("/", (req, res) => {
    res.status(200).json({
        ok: true,
        service: "MediConnect API",
        timestamp: new Date().toISOString()
    });
});

// Comprobar conexión con PostgreSQL
router.get("/db", async (req, res) => {
    try {
        const result = await prisma.$queryRaw`
            SELECT 1 AS result
        `;

        res.status(200).json({
            ok: true,
            service: "MediConnect API",
            database: "connected",
            result: Number(result[0].result)
        });

    } catch (error) {
        console.error("Error de conexión:", error);

        res.status(503).json({
            ok: false,
            database: "disconnected",
            message: "No se pudo conectar con la base de datos"
        });
    }
});

export default router;
