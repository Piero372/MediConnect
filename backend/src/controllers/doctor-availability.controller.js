
import { z } from "zod";
import { prisma } from "../config/prisma.js";

// Validar fechas ISO 8601 con zona horaria.
const dateTimeSchema = z.string().refine(
    value =>
        Number.isFinite(Date.parse(value)) &&
        /(?:Z|[+-]\d{2}:\d{2})$/i.test(value),
    "La fecha debe incluir una zona horaria válida"
);

// Validar creación de horarios.
const createSlotSchema = z.object({
    startAt: dateTimeSchema,
    endAt: dateTimeSchema
}).strict();

// Estados permitidos para modificar horarios.
const statusSchema = z.object({
    status: z.enum(["AVAILABLE", "BLOCKED"])
}).strict();

function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// Obtener el perfil del médico autenticado.
async function getVerifiedDoctor(tx, userId) {
    const doctor = await tx.doctorProfile.findUnique({
        where: {
            userId
        },
        select: {
            id: true,
            isVerified: true
        }
    });

    if (!doctor) {
        throw createError(
            "DOCTOR_PROFILE_NOT_FOUND",
            "No se encontró el perfil médico"
        );
    }

    if (!doctor.isVerified) {
        throw createError(
            "DOCTOR_NOT_VERIFIED",
            "El perfil médico no está verificado"
        );
    }

    return doctor;
}

// Manejo centralizado de errores.
function handleError(res, error, context, fallbackMessage) {
    const knownErrors = {
        DOCTOR_PROFILE_NOT_FOUND: {
            status: 404,
            message: "No se encontró el perfil médico"
        },
        DOCTOR_NOT_VERIFIED: {
            status: 403,
            message: "El perfil médico no está verificado"
        },
        SLOT_OVERLAP: {
            status: 409,
            message: "El horario se superpone con otro horario registrado"
        },
        SLOT_NOT_FOUND: {
            status: 404,
            message: "Horario no encontrado"
        },
        SLOT_BOOKED: {
            status: 409,
            message: "No puedes modificar un horario que ya tiene una reserva"
        }
    };

    const known = knownErrors[error.code];

    if (known) {
        return res.status(known.status).json({
            ok: false,
            message: known.message
        });
    }

    if (error.code === "P2002") {
        return res.status(409).json({
            ok: false,
            message: "Ya existe un horario con esos datos"
        });
    }

    console.error(context, error);

    return res.status(500).json({
        ok: false,
        message: fallbackMessage
    });
}

// ======================================
// 1. CONSULTAR HORARIOS DEL MÉDICO
// ======================================

export async function listDoctorAvailability(req, res) {
    try {
        const doctor = await prisma.doctorProfile.findUnique({
            where: {
                userId: req.authUser.id
            },
            select: {
                id: true,
                isVerified: true
            }
        });

        if (!doctor) {
            return res.status(404).json({
                ok: false,
                message: "No se encontró el perfil médico"
            });
        }

        if (!doctor.isVerified) {
            return res.status(403).json({
                ok: false,
                message: "El perfil médico no está verificado"
            });
        }

        const slots = await prisma.availabilitySlot.findMany({
            where: {
                doctorId: doctor.id,
                startAt: {
                    gte: new Date()
                }
            },

            select: {
                id: true,
                startAt: true,
                endAt: true,
                status: true,
                createdAt: true,
                updatedAt: true
            },

            orderBy: {
                startAt: "asc"
            },

            take: 200
        });

        return res.status(200).json({
            ok: true,
            total: slots.length,
            data: slots
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Error consultando horarios:",
            "No se pudieron consultar los horarios"
        );
    }
}

// ======================================
// 2. CREAR HORARIO MÉDICO
// ======================================

export async function createDoctorAvailability(req, res) {
    const validation = createSlotSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Datos del horario inválidos",
            errors: validation.error.issues
        });
    }

    const startAt = new Date(validation.data.startAt);
    const endAt = new Date(validation.data.endAt);

    if (startAt <= new Date()) {
        return res.status(400).json({
            ok: false,
            message: "No puedes registrar horarios pasados"
        });
    }

    if (endAt <= startAt) {
        return res.status(400).json({
            ok: false,
            message: "La hora de finalización debe ser posterior al inicio"
        });
    }

    try {
        const slot = await prisma.$transaction(async tx => {

            const doctor = await getVerifiedDoctor(
                tx,
                req.authUser.id
            );

            // Serializar la creación de horarios del mismo médico.
            await tx.$queryRaw`
                SELECT id
                FROM doctor_profiles
                WHERE id = ${doctor.id}::uuid
                FOR UPDATE
            `;

            // Comprobar superposición de horarios.
            const overlappingSlot = await tx.availabilitySlot.findFirst({
                where: {
                    doctorId: doctor.id,

                    startAt: {
                        lt: endAt
                    },

                    endAt: {
                        gt: startAt
                    }
                },

                select: {
                    id: true
                }
            });

            if (overlappingSlot) {
                throw createError(
                    "SLOT_OVERLAP",
                    "El horario se superpone con otro registrado"
                );
            }

            // Crear horario disponible.
            return tx.availabilitySlot.create({
                data: {
                    doctorId: doctor.id,
                    startAt,
                    endAt,
                    status: "AVAILABLE"
                },

                select: {
                    id: true,
                    startAt: true,
                    endAt: true,
                    status: true,
                    createdAt: true
                }
            });

        }, {
            maxWait: 5000,
            timeout: 10000
        });

        return res.status(201).json({
            ok: true,
            message: "Horario registrado correctamente",
            data: slot
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Error creando horario:",
            "No se pudo registrar el horario"
        );
    }
}

// ======================================
// 3. BLOQUEAR / HABILITAR HORARIO
// ======================================

export async function updateDoctorAvailabilityStatus(req, res) {

    const idValidation = z.string()
        .uuid()
        .safeParse(req.params.id);

    if (!idValidation.success) {
        return res.status(400).json({
            ok: false,
            message: "Identificador de horario inválido"
        });
    }

    const validation = statusSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Estado de horario inválido",
            errors: validation.error.issues
        });
    }

    try {
        const slot = await prisma.$transaction(async tx => {

            const doctor = await getVerifiedDoctor(
                tx,
                req.authUser.id
            );

            // Bloquear únicamente un horario perteneciente al médico.
            const slots = await tx.$queryRaw`
                SELECT id, status
                FROM availability_slots
                WHERE id = ${idValidation.data}::uuid
                AND "doctorId" = ${doctor.id}::uuid
                FOR UPDATE
            `;

            if (slots.length === 0) {
                throw createError(
                    "SLOT_NOT_FOUND",
                    "Horario no encontrado"
                );
            }

            const currentStatus = slots[0].status;
            const newStatus = validation.data.status;

            // No permitir modificar horarios reservados.
            if (currentStatus === "BOOKED") {
                throw createError(
                    "SLOT_BOOKED",
                    "El horario ya tiene una reserva"
                );
            }

            // Actualizar el estado.
            return tx.availabilitySlot.update({
                where: {
                    id: idValidation.data
                },

                data: {
                    status: newStatus
                },

                select: {
                    id: true,
                    startAt: true,
                    endAt: true,
                    status: true,
                    updatedAt: true
                }
            });

        }, {
            maxWait: 5000,
            timeout: 10000
        });

        return res.status(200).json({
            ok: true,
            message: slot.status === "BLOCKED"
                ? "Horario bloqueado correctamente"
                : "Horario habilitado correctamente",
            data: slot
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Error actualizando horario:",
            "No se pudo actualizar el horario"
        );
    }
}
