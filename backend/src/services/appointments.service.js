
import { prisma } from "../config/prisma.js";

function bookingError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

export async function bookAppointment(userId, data) {

    return prisma.$transaction(async (tx) => {

        // 1. Obtener el perfil del paciente
        const patient = await tx.patientProfile.findUnique({
            where: {
                userId
            }
        });

        if (!patient) {
            throw bookingError(
                "PATIENT_NOT_FOUND",
                "No se encontró el perfil del paciente"
            );
        }

        // 2. Bloquear la fila del horario en PostgreSQL
        const slots = await tx.$queryRaw`
            SELECT
                id,
                status,
                "startAt",
                "endAt",
                "doctorId"
            FROM availability_slots
            WHERE id = ${data.slotId}::uuid
            FOR UPDATE
        `;

        if (slots.length === 0) {
            throw bookingError(
                "SLOT_NOT_FOUND",
                "El horario solicitado no existe"
            );
        }

        const slot = slots[0];

        // 3. Verificar que el horario esté disponible
        if (slot.status !== "AVAILABLE") {
            throw bookingError(
                "SLOT_UNAVAILABLE",
                "Este horario ya no está disponible"
            );
        }

        // 4. Verificar que la fecha no haya pasado
        if (new Date(slot.startAt) <= new Date()) {
            throw bookingError(
                "SLOT_EXPIRED",
                "No puedes reservar un horario pasado"
            );
        }

        // 5. Verificar que el médico siga habilitado
        const doctor = await tx.doctorProfile.findFirst({
            where: {
                id: slot.doctorId,
                isVerified: true,
                user: {
                    isActive: true
                }
            }
        });

        if (!doctor) {
            throw bookingError(
                "DOCTOR_UNAVAILABLE",
                "El médico no está disponible"
            );
        }

        // 6. Comprobar que no exista otra cita activa
        const existingAppointment = await tx.appointment.findFirst({
            where: {
                slotId: data.slotId,
                status: {
                    in: ["PENDING", "CONFIRMED"]
                }
            }
        });

        if (existingAppointment) {
            throw bookingError(
                "SLOT_UNAVAILABLE",
                "Este horario ya tiene una reserva"
            );
        }

        // 7. Crear la cita
        const appointment = await tx.appointment.create({
            data: {
                patientId: patient.id,
                slotId: data.slotId,
                reason: data.reason || null,
                status: "CONFIRMED"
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
                }
            }
        });

        // 8. Marcar horario como reservado
        await tx.availabilitySlot.update({
            where: {
                id: data.slotId
            },

            data: {
                status: "BOOKED"
            }
        });

        return appointment;

    }, {
        maxWait: 5000,
        timeout: 10000
    });
}

export async function cancelAppointment(userId, appointmentId) {

    return prisma.$transaction(async (tx) => {

        // 1. Obtener el perfil del paciente
        const patient = await tx.patientProfile.findUnique({
            where: { userId }
        });

        if (!patient) {
            throw bookingError(
                "PATIENT_NOT_FOUND",
                "Perfil de paciente no encontrado"
            );
        }

        // 2. Bloquear la cita y comprobar que pertenece al paciente
        const appointments = await tx.$queryRaw`
            SELECT id, status, "slotId"
            FROM appointments
            WHERE id = ${appointmentId}::uuid
            AND "patientId" = ${patient.id}::uuid
            FOR UPDATE
        `;

        if (appointments.length === 0) {
            throw bookingError(
                "APPOINTMENT_NOT_FOUND",
                "Cita no encontrada"
            );
        }

        const appointment = appointments[0];

        // 3. Comprobar si puede cancelarse
        if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
            throw bookingError(
                "APPOINTMENT_NOT_CANCELLABLE",
                "Esta cita no puede cancelarse"
            );
        }

        // 4. Comprobar pagos pendientes o aprobados
        const activePayment = await tx.payment.findFirst({
            where: {
                appointmentId,
                status: {
                    in: ["PENDING", "APPROVED"]
                }
            }
        });

        if (activePayment) {
            throw bookingError(
                "PAYMENT_REQUIRES_ATTENTION",
                "La cita tiene un pago pendiente o aprobado. Debe resolverse antes de cancelar."
            );
        }

        // 5. Bloquear el horario
        const slots = await tx.$queryRaw`
            SELECT id, status
            FROM availability_slots
            WHERE id = ${appointment.slotId}::uuid
            FOR UPDATE
        `;

        if (slots.length === 0) {
            throw bookingError(
                "SLOT_NOT_FOUND",
                "No se encontró el horario asociado"
            );
        }

        const slot = slots[0];

        // 6. Cambiar el estado de la cita
        const cancelledAppointment = await tx.appointment.update({
            where: {
                id: appointmentId
            },

            data: {
                status: "CANCELLED"
            }
        });

        // 7. Comprobar que no existan otras citas activas
        const otherAppointment = await tx.appointment.findFirst({
            where: {
                slotId: appointment.slotId,
                id: {
                    not: appointmentId
                },
                status: {
                    in: ["PENDING", "CONFIRMED"]
                }
            }
        });

        // 8. Liberar el horario si corresponde
        if (
            slot.status === "BOOKED" &&
            !otherAppointment
        ) {
            await tx.availabilitySlot.update({
                where: {
                    id: appointment.slotId
                },

                data: {
                    status: "AVAILABLE"
                }
            });
        }

        return cancelledAppointment;

    }, {
        maxWait: 5000,
        timeout: 10000
    });
}
