
import { Router } from "express";

import {
    authenticateToken,
    authorizeRoles
} from "../middlewares/auth.middleware.js";

import {
    getDoctorDashboard
} from "../controllers/doctor.controller.js";

import {
    listDoctorAvailability,
    createDoctorAvailability,
    updateDoctorAvailabilityStatus
} from "../controllers/doctor-availability.controller.js";

const router = Router();

// Todas las rutas requieren autenticación
// y el rol DOCTOR.
router.use(
    authenticateToken,
    authorizeRoles("DOCTOR")
);

// Dashboard del médico.
router.get("/dashboard", getDoctorDashboard);

// Gestión de horarios médicos.
router.get("/availability", listDoctorAvailability);

router.post("/availability", createDoctorAvailability);

router.patch(
    "/availability/:id/status",
    updateDoctorAvailabilityStatus
);

export default router;
