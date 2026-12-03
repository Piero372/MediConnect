
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    login,
    getHomePath
} from "../services/auth.service";

export default function LoginPage() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const user = await login(email, password);

navigate(getHomePath(user.role), {
    replace: true
});

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo iniciar sesión"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-container">
            <section className="auth-card">

                <div className="brand">
                    <div className="brand-icon">✚</div>
                    <h1>MediConnect</h1>
                    <p>Tu salud, conectada contigo</p>
                </div>

                <h2>Bienvenido nuevamente</h2>
                <p className="subtitle">
                    Ingresa a tu cuenta para continuar.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Correo electrónico</label>
                    <input
                        type="email"
                        placeholder="ejemplo@correo.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />

                    <label>Contraseña</label>
                    <input
                        type="password"
                        placeholder="Ingresa tu contraseña"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Ingresando..." : "Iniciar sesión"}
                    </button>

                </form>

                <p className="auth-footer">
                    ¿No tienes una cuenta?
                    {" "}
                    <Link to="/register">Regístrate aquí</Link>
                </p>

            </section>
        </main>
    );
}
