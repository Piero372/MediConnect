
import { getAccessToken } from "./auth.service";

const API_URL = import.meta.env.VITE_API_URL;

export type AvailabilityStatus =
    | "AVAILABLE"
    | "BOOKED"
    | "BLOCKED";

export interface DoctorAvailabilitySlot {
    id: string;
    startAt: string;
    endAt: string;
    status: AvailabilityStatus;
    createdAt?: string;
    updatedAt?: string;
}

interface ApiResponse<T> {
    ok: boolean;
    message?: string;
    total?: number;
    data: T;
}

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getAccessToken();

    if (!token) {
        throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
    }

    const headers = new Headers(options.headers);

    headers.set("Authorization", `Bearer ${token}`);

    if (options.body) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(
        `${API_URL}/doctor/availability${path}`,
        {
            ...options,
            headers
        }
    );

    const result = await response.json() as ApiResponse<T>;

    if (!response.ok) {
        throw new Error(
            result.message || "Error al gestionar los horarios"
        );
    }

    return result.data;
}

// Consultar horarios.
export async function getDoctorAvailability() {
    return request<DoctorAvailabilitySlot[]>("", {
        method: "GET"
    });
}

// Crear horario.
export async function createDoctorAvailability(
    startAt: string,
    endAt: string
) {
    return request<DoctorAvailabilitySlot>("", {
        method: "POST",
        body: JSON.stringify({
            startAt,
            endAt
        })
    });
}

// Bloquear o habilitar horario.
export async function updateDoctorAvailabilityStatus(
    id: string,
    status: "AVAILABLE" | "BLOCKED"
) {
    return request<DoctorAvailabilitySlot>(
        `/${encodeURIComponent(id)}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({ status })
        }
    );
}
