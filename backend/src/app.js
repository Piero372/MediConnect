
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes.js";

import adminRoutes from "./routes/admin.routes.js";
import doctorRoutes from "./routes/doctor.routes.js";
import healthRoutes from "./routes/health.routes.js";

import doctorsPublicRoutes from "./routes/doctors.routes.js";
import specialtiesRoutes from "./routes/specialties.routes.js";

import appointmentsRoutes from "./routes/appointments.routes.js";
const app = express();

// Seguridad HTTP
app.use(helmet());

// Comunicación con React
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5174"
}));

// Procesamiento de JSON
app.use(express.json());

// Registro de solicitudes
app.use(morgan("dev"));

// Ruta principal
app.get("/", (req, res) => {
    res.status(200).json({
        ok: true,
        message: "Bienvenido a MediConnect API",
        status: "running"
    });
});

// Rutas de la API
app.use("/api/health", healthRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);

app.use("/api/doctors", doctorsPublicRoutes);
app.use("/api/specialties", specialtiesRoutes);

app.use("/api/appointments", appointmentsRoutes);
// Ruta no encontrada
app.use((req, res) => {
    res.status(404).json({
        ok: false,
        message: "Ruta no encontrada"
    });
});

export default app;
