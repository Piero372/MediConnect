
const API_URL = import.meta.env.VITE_API_URL;

export interface AuthUser {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: "PATIENT" | "DOCTOR" | "ADMIN";
}

function saveToken(token: string) {
    sessionStorage.setItem("mediconnect_token", token);
}

export function getAccessToken() {
    return sessionStorage.getItem("mediconnect_token");
}

export function logout() {
    sessionStorage.removeItem("mediconnect_token");
}

export async function login(email: string, password: string) {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Error al iniciar sesión");
    }

    saveToken(data.accessToken);

    return data.user as AuthUser;
}

export async function register(userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
}) {
    const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(userData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Error al registrarse");
    }

    saveToken(data.accessToken);

    return data.user as AuthUser;
}

export async function getMe(): Promise<AuthUser> {
    const token = getAccessToken();

    if (!token) {
        throw new Error("No existe una sesión activa");
    }

    const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        logout();
        throw new Error(data.message || "Sesión inválida");
    }

    return data.user as AuthUser;
}

export function getHomePath(role: AuthUser["role"]): string {
    switch (role) {
        case "DOCTOR":
            return "/doctor/dashboard";

        case "ADMIN":
            return "/admin/dashboard";

        case "PATIENT":
        default:
            return "/dashboard";
    }
}

