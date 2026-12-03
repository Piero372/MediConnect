
import { Router } from "express";

import {
    authenticateToken,
    authorizeRoles
} from "../middlewares/auth.middleware.js";

const router = Router();

// Todas las rutas administrativas requieren autenticación
// y el rol ADMIN.
router.use(authenticateToken, authorizeRoles("ADMIN"));

// Panel administrativo
router.get("/dashboard", (req, res) => {
    res.status(200).json({
        ok: true,
        message: "Bienvenido al panel administrativo de MediConnect",
        user: req.authUser
    });
});

export default router;
