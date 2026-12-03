
import { z } from "zod";

import { prisma } from "../config/prisma.js";

import {
    bookAppointment
} from "../services/appointments.service.js";

const appointmentSchema = z.object({
    slotId: z.string().uuid(),

    reason: z.string()
        .trim()
        .max(500)
        .optional()
}).strict();

// Registrar una cita
export async function createAppointment(req, res) {

    const validation = appointmentSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Datos de reserva inválidos",
            errors: validation.error.issues
        });
    }

    try {
        const appointment = await bookAppointment(
            req.authUser.id,
            validation.data
        );

        return res.status(201).json({
            ok: true,
            message: "Cita reservada correctamente",
            data: appointment
        });

    } catch (error) {

        const errorResponses = {
            PATIENT_NOT_FOUND: 404,
            SLOT_NOT_FOUND: 404,
            SLOT_UNAVAILABLE: 409,
            SLOT_EXPIRED: 409,
            DOCTOR_UNAVAILABLE: 409
        };

        const status = errorResponses[error.code];

        if (status) {
            return res.status(status).json({
                ok: false,
                message: error.message
            });
        }

        console.error("Error reservando cita:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudo procesar la reserva"
        });
    }
}

// Consultar las citas del paciente
export async function getMyAppointments(req, res) {

    try {
        const patient = await prisma.patientProfile.findUnique({
            where: {
                userId: req.authUser.id
            }
        });

        if (!patient) {
            return res.status(404).json({
                ok: false,
                message: "Perfil de paciente no encontrado"
            });
        }

        const appointments = await prisma.appointment.findMany({
            where: {
                patientId: patient.id
            },

            include: {
                slot: {
                    select: {
                        startAt: true,
                        endAt: true,

                        doctor: {
                            select: {
                                user: {
                                    select: {
                                        firstName: true,
                                        lastName: true
                                    }
                                }
                            }
                        }
                    }
                },

                payments: {
                    select: {
                        amount: true,
                        currency: true,
                        status: true
                    }
                }
            },

            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            ok: true,
            total: appointments.length,
            data: appointments
        });

    } catch (error) {
        console.error("Error consultando citas:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudieron consultar las citas"
        });
    }
}

import {
    cancelAppointment
} from "../services/appointments.service.js";

// Cancelar una cita
export async function cancelMyAppointment(req, res) {

    const validation = z.string()
        .uuid()
        .safeParse(req.params.id);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Identificador de cita inválido"
        });
    }

    try {
        const appointment = await cancelAppointment(
            req.authUser.id,
            validation.data
        );

        return res.status(200).json({
            ok: true,
            message: "Cita cancelada correctamente",
            data: appointment
        });

    } catch (error) {

        const errorResponses = {
            PATIENT_NOT_FOUND: 404,
            APPOINTMENT_NOT_FOUND: 404,
            APPOINTMENT_NOT_CANCELLABLE: 409,
            PAYMENT_REQUIRES_ATTENTION: 409,
            SLOT_NOT_FOUND: 409
        };

        const status = errorResponses[error.code];

        if (status) {
            return res.status(status).json({
                ok: false,
                message: error.message
            });
        }

        console.error("Error cancelando cita:", error);

        return res.status(500).json({
            ok: false,
            message: "No se pudo cancelar la cita"
        });
    }
}

