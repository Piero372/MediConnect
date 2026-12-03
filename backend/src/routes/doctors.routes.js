
import { Router } from "express";

import {
    listDoctors,
    listDoctorAvailability
} from "../controllers/doctors.controller.js";

const router = Router();

router.get("/", listDoctors);

router.get("/:id/availability", listDoctorAvailability);

export default router;
