
import { z } from "zod";
import { prisma } from "../config/prisma.js";

// Listar médicos disponibles
export async function listDoctors(req, res) {
    try {
        const doctors = await prisma.doctorProfile.findMany({
            where: {
                isVerified: true,
                user: {
                    isActive: true
                }
            },

            select: {
                id: true,
                biography: true,
                consultationFee: true,

                user: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                },

                specialties: {
                    select: {
                        specialty: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                }
            },

            orderBy: {
                user: {
                    lastName: "asc"
                }
            }
        });

        return res.status(200).json({
            ok: true,
            total: doctors.length,
            data: doctors
        });

    } catch (error) {
        console.error("Error listando médicos:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudieron consultar los médicos"
        });
    }
}

// Consultar horarios disponibles de un médico
export async function listDoctorAvailability(req, res) {
    const validation = z.string().uuid().safeParse(req.params.id);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Identificador de médico inválido"
        });
    }

    try {
        const doctor = await prisma.doctorProfile.findFirst({
            where: {
                id: validation.data,
                isVerified: true,
                user: {
                    isActive: true
                }
            },

            select: {
                id: true
            }
        });

        if (!doctor) {
            return res.status(404).json({
                ok: false,
                message: "Médico no encontrado"
            });
        }

        const slots = await prisma.availabilitySlot.findMany({
            where: {
                doctorId: doctor.id,
                status: "AVAILABLE",
                startAt: {
                    gt: new Date()
                }
            },

            select: {
                id: true,
                startAt: true,
                endAt: true
            },

            orderBy: {
                startAt: "asc"
            },

            take: 100
        });

        return res.status(200).json({
            ok: true,
            total: slots.length,
            data: slots
        });

    } catch (error) {
        console.error("Error consultando horarios:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudieron consultar los horarios"
        });
    }
}
