
import { Router } from "express";

import {
    authenticateToken,
    authorizeRoles
} from "../middlewares/auth.middleware.js";

import {
    createAppointment,
    getMyAppointments
} from "../controllers/appointments.controller.js";

import {
    cancelMyAppointment
} from "../controllers/appointments.controller.js";

const router = Router();

// Todas las rutas requieren autenticación
// y el rol de paciente.
router.use(
    authenticateToken,
    authorizeRoles("PATIENT")
);

router.post("/", createAppointment);

router.get("/me", getMyAppointments);

router.patch("/:id/cancel", cancelMyAppointment);
export default router;
