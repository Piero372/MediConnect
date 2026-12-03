
import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";

import {
    getAccessToken,
    getMe,
    type AuthUser
} from "../services/auth.service";

interface Props {
    children: ReactNode;
    allowedRoles?: AuthUser["role"][];
}

export default function ProtectedRoute({
    children,
    allowedRoles
}: Props) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function verifySession() {
            try {
                const currentUser = await getMe();

                if (!cancelled) {
                    setUser(currentUser);
                }
            } catch {
                if (!cancelled) {
                    setUser(null);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void verifySession();

        return () => {
            cancelled = true;
        };
    }, []);

    if (loading) {
        return <p>Verificando sesión...</p>;
    }

    if (!getAccessToken() || !user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        const destination =
            user.role === "DOCTOR"
                ? "/doctor/dashboard"
                : user.role === "PATIENT"
                    ? "/dashboard"
                    : "/login";

        return <Navigate to={destination} replace />;
    }

    return children;
}
