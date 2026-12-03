
import "dotenv/config";

import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({ adapter });

async function main() {
    const email = process.env.DEMO_DOCTOR_EMAIL;
    const password = process.env.DEMO_DOCTOR_PASSWORD;

    if (!email || !password) {
        throw new Error("Faltan las credenciales del médico de prueba");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // 1. Crear o actualizar el médico de demostración
    const doctor = await prisma.user.upsert({
        where: { email },

        update: {
            firstName: "Carlos",
            lastName: "Ramirez",
            passwordHash,
            role: "DOCTOR",
            isActive: true
        },

        create: {
            firstName: "Carlos",
            lastName: "Ramirez",
            email,
            passwordHash,
            role: "DOCTOR",
            doctorProfile: {
                create: {
                    licenseNumber: "DEMO-LIC-0001",
                    biography: "Medico de demostracion de MediConnect",
                    consultationFee: 80,
                    isVerified: true
                }
            }
        }
    });

    // 2. Crear el perfil profesional si no existe
    const profile = await prisma.doctorProfile.upsert({
        where: { userId: doctor.id },

        update: {
            isVerified: true
        },

        create: {
            userId: doctor.id,
            licenseNumber: "DEMO-LIC-0001",
            biography: "Medico de demostracion de MediConnect",
            consultationFee: 80,
            isVerified: true
        }
    });

    // 3. Crear especialidad
    const specialty = await prisma.specialty.upsert({
        where: { name: "Medicina General" },

        update: {},

        create: {
            name: "Medicina General",
            description: "Atencion medica general"
        }
    });

    // 4. Relacionar medico y especialidad
    await prisma.doctorSpecialty.upsert({
        where: {
            doctorId_specialtyId: {
                doctorId: profile.id,
                specialtyId: specialty.id
            }
        },

        update: {},

        create: {
            doctorId: profile.id,
            specialtyId: specialty.id
        }
    });

    // 5. Crear tres horarios para mañana
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);

    for (let i = 0; i < 3; i++) {
        const startAt = new Date(
            tomorrow.getTime() + i * 30 * 60 * 1000
        );

        const endAt = new Date(
            startAt.getTime() + 30 * 60 * 1000
        );

        await prisma.availabilitySlot.upsert({
            where: {
                doctorId_startAt_endAt: {
                    doctorId: profile.id,
                    startAt,
                    endAt
                }
            },

            update: {},

            create: {
                doctorId: profile.id,
                startAt,
                endAt,
                status: "AVAILABLE"
            }
        });
    }

    console.log("Medico de demostracion creado correctamente");
    console.log("Correo:", email);
    console.log("Especialidad:", specialty.name);
    console.log("Horarios preparados: 3");
}

main()
    .catch(error => {
        console.error("Error ejecutando seed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
