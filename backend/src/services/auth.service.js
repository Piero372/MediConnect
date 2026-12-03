
import bcrypt from "bcryptjs";

import { prisma } from "../config/prisma.js";
import { signAccessToken } from "../config/jwt.js";

export async function registerPatient(data) {
    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
        data: {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phone || null,
            passwordHash,
            role: "PATIENT",

            patientProfile: {
                create: {}
            }
        },

        select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            createdAt: true
        }
    });

    const accessToken = signAccessToken(user);

    return { user, accessToken };
}

export async function loginUser(email, password) {
    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user || !user.isActive) {
        return null;
    }

    const passwordValid = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!passwordValid) {
        return null;
    }

    const safeUser = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
    };

    const accessToken = signAccessToken(safeUser);

    return {
        user: safeUser,
        accessToken
    };
}
