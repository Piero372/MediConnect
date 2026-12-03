
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

if (!process.env.DATABASE_URL || !process.env.DEMO_DOCTOR_PASSWORD) {
    throw new Error("Faltan DATABASE_URL o DEMO_DOCTOR_PASSWORD");
}

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({ adapter });

const doctors = [
    {
        firstName: "Maria Fernanda",
        lastName: "Torres",
        email: "maria.torres@mediconnect.demo",
        licenseNumber: "DEMO-LIC-0002",
        specialty: "Cardiologia",
        description: "Atencion cardiologica de demostracion.",
        fee: 100
    },
    {
        firstName: "Luis Alberto",
        lastName: "Mendoza",
        email: "luis.mendoza@mediconnect.demo",
        licenseNumber: "DEMO-LIC-0003",
        specialty: "Pediatria",
        description: "Atencion pediatrica de demostracion.",
        fee: 80
    },
    {
        firstName: "Valeria",
        lastName: "Castillo",
        email: "valeria.castillo@mediconnect.demo",
        licenseNumber: "DEMO-LIC-0004",
        specialty: "Dermatologia",
        description: "Atencion dermatologica de demostracion.",
        fee: 90
    }
];

async function main() {
    const passwordHash = await bcrypt.hash(
        process.env.DEMO_DOCTOR_PASSWORD,
        12
    );

    // Horarios del siguiente dia, hora de Lima.
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);

    for (const item of doctors) {
        const existing = await prisma.user.findUnique({
            where: { email: item.email },
            select: { id: true, role: true }
        });

        if (existing && existing.role !== "DOCTOR") {
            throw new Error(
                `El correo ${item.email} ya pertenece a otro rol`
            );
        }

        // Crear o actualizar la cuenta del medico.
        const user = await prisma.user.upsert({
            where: { email: item.email },
            update: {
                firstName: item.firstName,
                lastName: item.lastName,
                passwordHash,
                role: "DOCTOR",
                isActive: true
            },
            create: {
                firstName: item.firstName,
                lastName: item.lastName,
                email: item.email,
                passwordHash,
                role: "DOCTOR",
                isActive: true
            }
        });

        // Crear o actualizar perfil profesional.
        const profile = await prisma.doctorProfile.upsert({
            where: { userId: user.id },
            update: {
                licenseNumber: item.licenseNumber,
                biography: item.description,
                consultationFee: item.fee,
                isVerified: true
            },
            create: {
                userId: user.id,
                licenseNumber: item.licenseNumber,
                biography: item.description,
                consultationFee: item.fee,
                isVerified: true
            }
        });

        // Crear especialidad.
        const specialty = await prisma.specialty.upsert({
            where: { name: item.specialty },
            update: {
                description: item.description
            },
            create: {
                name: item.specialty,
                description: item.description
            }
        });

        // Relacionar medico y especialidad.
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

        // Preparar tres horarios de 30 minutos.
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

        console.log(`MEDICO: ${item.firstName} ${item.lastName}`);
        console.log(`CORREO: ${item.email}`);
        console.log(`ESPECIALIDAD: ${item.specialty}`);
        console.log("HORARIOS CONFIGURADOS: 3");
        console.log("--------------------------------");
    }

    console.log("PROCESO COMPLETADO: 3 medicos adicionales.");
}

main()
    .catch(error => {
        console.error("ERROR:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
