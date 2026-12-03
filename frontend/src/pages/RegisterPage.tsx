
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/auth.service";

export default function RegisterPage() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            await register(form);
            navigate("/dashboard");

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Error al registrarse"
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
                    <p>Únete a nuestra comunidad</p>
                </div>

                <h2>Crear cuenta</h2>
                <p className="subtitle">
                    Regístrate como paciente.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Nombres</label>
                    <input
                        name="firstName"
                        value={form.firstName}
                        onChange={handleChange}
                        required
                    />

                    <label>Apellidos</label>
                    <input
                        name="lastName"
                        value={form.lastName}
                        onChange={handleChange}
                        required
                    />

                    <label>Correo electrónico</label>
                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Teléfono</label>
                    <input
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                    />

                    <label>Contraseña</label>
                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        minLength={8}
                        required
                    />

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Registrando..." : "Crear cuenta"}
                    </button>

                </form>

                <p className="auth-footer">
                    ¿Ya tienes una cuenta?
                    {" "}
                    <Link to="/login">Inicia sesión</Link>
                </p>

            </section>
        </main>
    );
}
