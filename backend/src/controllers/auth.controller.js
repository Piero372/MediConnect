
import {
    registerSchema,
    loginSchema
} from "../validators/auth.schemas.js";

import {
    registerPatient,
    loginUser
} from "../services/auth.service.js";

export async function register(req, res) {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Datos de registro inválidos",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    try {
        const result = await registerPatient(validation.data);

        return res.status(201).json({
            ok: true,
            message: "Paciente registrado correctamente",
            ...result
        });

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                ok: false,
                message: "El correo o documento ya está registrado"
            });
        }

        console.error("Error en registro:", error);

        return res.status(500).json({
            ok: false,
            message: "Error interno al registrar usuario"
        });
    }
}

export async function login(req, res) {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            ok: false,
            message: "Datos de inicio de sesión inválidos"
        });
    }

    try {
        const { email, password } = validation.data;

        const result = await loginUser(email, password);

        if (!result) {
            return res.status(401).json({
                ok: false,
                message: "Correo o contraseña incorrectos"
            });
        }

        return res.status(200).json({
            ok: true,
            message: "Inicio de sesión exitoso",
            ...result
        });

    } catch (error) {
        console.error("Error en login:", error);

        return res.status(500).json({
            ok: false,
            message: "Error interno al iniciar sesión"
        });
    }
}

export async function getMe(req, res) {
    return res.status(200).json({
        ok: true,
        user: req.authUser
    });
}
