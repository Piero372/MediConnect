
import { prisma } from "../config/prisma.js";

// Dashboard principal del médico
export async function getDoctorDashboard(req, res) {
    try {
        // Buscar el perfil médico asociado al usuario autenticado
        const doctor = await prisma.doctorProfile.findUnique({
            where: {
                userId: req.authUser.id
            },
            select: {
                id: true,
                licenseNumber: true,
                biography: true,
                consultationFee: true,
                isVerified: true
            }
        });

        if (!doctor) {
            return res.status(404).json({
                ok: false,
                message: "No se encontró el perfil médico"
            });
        }

        // Todas las consultas quedan limitadas al médico autenticado
        const where = {
            slot: {
                is: {
                    doctorId: doctor.id
                }
            }
        };

        // Obtener citas y estadísticas
        const [
            appointments,
            total,
            pending,
            confirmed,
            completed,
            cancelled,
            noShow
        ] = await Promise.all([

            prisma.appointment.findMany({
                where,

                select: {
                    id: true,
                    reason: true,
                    status: true,
                    createdAt: true,

                    slot: {
                        select: {
                            startAt: true,
                            endAt: true
                        }
                    },

                    patient: {
                        select: {
                            user: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    email: true
                                }
                            }
                        }
                    }
                },

                orderBy: {
                    slot: {
                        startAt: "asc"
                    }
                },

                take: 100
            }),

            prisma.appointment.count({ where }),

            prisma.appointment.count({
                where: { ...where, status: "PENDING" }
            }),

            prisma.appointment.count({
                where: { ...where, status: "CONFIRMED" }
            }),

            prisma.appointment.count({
                where: { ...where, status: "COMPLETED" }
            }),

            prisma.appointment.count({
                where: { ...where, status: "CANCELLED" }
            }),

            prisma.appointment.count({
                where: { ...where, status: "NO_SHOW" }
            })
        ]);

        return res.status(200).json({
            ok: true,

            doctor: {
                id: doctor.id,
                firstName: req.authUser.firstName,
                lastName: req.authUser.lastName,
                email: req.authUser.email,
                licenseNumber: doctor.licenseNumber,
                biography: doctor.biography,
                consultationFee: doctor.consultationFee,
                isVerified: doctor.isVerified
            },

            summary: {
                total,
                pending,
                confirmed,
                completed,
                cancelled,
                noShow
            },

            appointments
        });

    } catch (error) {
        console.error("Error en dashboard médico:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudo cargar el panel médico"
        });
    }
}
