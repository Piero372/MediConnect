
import { getAccessToken } from "./auth.service";

const API_URL = import.meta.env.VITE_API_URL;

export interface Doctor {
    id: string;
    biography: string | null;
    consultationFee: string | number;
    user: {
        firstName: string;
        lastName: string;
    };
    specialties: {
        specialty: {
            id: string;
            name: string;
        };
    }[];
}

export interface Specialty {
    id: string;
    name: string;
    description: string | null;
}

export interface AvailabilitySlot {
    id: string;
    startAt: string;
    endAt: string;
}

export interface Appointment {
    id: string;
    reason: string | null;
    status: string;
    slot: {
        startAt: string;
        endAt: string;
        doctor: {
            user: {
                firstName: string;
                lastName: string;
            };
        };
    };
}

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getAccessToken();

    const headers = new Headers(options.headers);

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    if (options.body) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Error en la solicitud");
    }

    return data as T;
}

export async function getDoctors(): Promise<Doctor[]> {
    const result = await request<{ data: Doctor[] }>("/doctors");
    return result.data;
}

export async function getSpecialties(): Promise<Specialty[]> {
    const result = await request<{ data: Specialty[] }>("/specialties");
    return result.data;
}

export async function getAvailability(
    doctorId: string
): Promise<AvailabilitySlot[]> {
    const result = await request<{ data: AvailabilitySlot[] }>(
        `/doctors/${doctorId}/availability`
    );

    return result.data;
}

export async function bookAppointment(
    slotId: string,
    reason: string
) {
    return request("/appointments", {
        method: "POST",
        body: JSON.stringify({ slotId, reason })
    });
}

export async function getMyAppointments(): Promise<Appointment[]> {
    const result = await request<{ data: Appointment[] }>(
        "/appointments/me"
    );

    return result.data;
}

export async function cancelAppointment(id: string) {
    return request(`/appointments/${id}/cancel`, {
        method: "PATCH"
    });
}
