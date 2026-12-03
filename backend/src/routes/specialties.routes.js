
import { Router } from "express";

import {
    listSpecialties
} from "../controllers/specialties.controller.js";

const router = Router();

router.get("/", listSpecialties);

export default router;
