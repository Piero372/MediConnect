
import { prisma } from "../config/prisma.js";

export async function listSpecialties(req, res) {
    try {
        const specialties = await prisma.specialty.findMany({
            orderBy: {
                name: "asc"
            },

            select: {
                id: true,
                name: true,
                description: true
            }
        });

        return res.status(200).json({
            ok: true,
            total: specialties.length,
            data: specialties
        });

    } catch (error) {
        console.error("Error consultando especialidades:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudieron consultar las especialidades"
        });
    }
}
