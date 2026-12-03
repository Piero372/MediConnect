
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
    register,
    login,
    getMe
} from "../controllers/auth.controller.js";

import {
    authenticateToken
} from "../middlewares/auth.middleware.js";

const router = Router();

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        ok: false,
        message: "Demasiados registros. Intenta más tarde."
    }
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        ok: false,
        message: "Demasiados intentos. Intenta más tarde."
    }
});

router.post("/register", registerLimiter, register);

router.post("/login", loginLimiter, login);

router.get("/me", authenticateToken, getMe);

export default router;
