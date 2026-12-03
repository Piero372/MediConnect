
import { z } from "zod";

export const registerSchema = z.object({
    firstName: z.string().trim().min(2).max(80),
    lastName: z.string().trim().min(2).max(80),

    email: z.string()
        .trim()
        .email()
        .max(254)
        .transform(value => value.toLowerCase()),

    password: z.string()
        .min(8)
        .max(72)
        .refine(
            value => Buffer.byteLength(value, "utf8") <= 72,
            "La contraseña supera el límite permitido"
        ),

    phone: z.string().trim().max(25).optional()
}).strict();

export const loginSchema = z.object({
    email: z.string()
        .trim()
        .email()
        .max(254)
        .transform(value => value.toLowerCase()),

    password: z.string().min(1).max(72)
}).strict();
