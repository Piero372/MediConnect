
import { getAccessToken } from "./auth.service";

const API_URL = import.meta.env.VITE_API_URL;

export interface DoctorAppointment {
    id: string;
    reason: string | null;
    status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
    createdAt: string;

    slot: {
        startAt: string;
        endAt: string;
    };

    patient: {
        user: {
            firstName: string;
            lastName: string;
            email: string;
        };
    };
}

export interface DoctorDashboardData {
    ok: boolean;

    doctor: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        licenseNumber: string;
        biography: string | null;
        consultationFee: string;
        isVerified: boolean;
    };

    summary: {
        total: number;
        pending: number;
        confirmed: number;
        completed: number;
        cancelled: number;
        noShow: number;
    };

    appointments: DoctorAppointment[];
}

export async function getDoctorDashboard(): Promise<DoctorDashboardData> {

    const token = getAccessToken();

    if (!token) {
        throw new Error("No existe una sesión activa");
    }

    const response = await fetch(`${API_URL}/doctor/dashboard`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "No se pudo cargar el panel médico"
        );
    }

    return data as DoctorDashboardData;
}
