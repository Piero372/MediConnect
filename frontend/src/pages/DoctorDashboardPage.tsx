
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { logout } from "../services/auth.service";

import {
    getDoctorDashboard,
    type DoctorDashboardData,
    type DoctorAppointment
} from "../services/doctor.service";

import "./DoctorDashboardPage.css";

import DoctorAvailabilitySection from "../components/DoctorAvailabilitySection";

function formatDate(value: string) {
    return new Intl.DateTimeFormat("es-PE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Lima"
    }).format(new Date(value));
}

function formatMoney(value: string) {
    return Number(value).toLocaleString("es-PE", {
        style: "currency",
        currency: "PEN"
    });
}

function statusLabel(status: DoctorAppointment["status"]) {
    const labels = {
        PENDING: "Pendiente",
        CONFIRMED: "Confirmada",
        COMPLETED: "Completada",
        CANCELLED: "Cancelada",
        NO_SHOW: "No asistió"
    };

    return labels[status];
}

export default function DoctorDashboardPage() {
    const navigate = useNavigate();

    const [data, setData] = useState<DoctorDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            try {
                setLoading(true);
                setError("");

                const result = await getDoctorDashboard();

                if (active) {
                    setData(result);
                }

            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "No se pudo cargar el panel médico"
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            active = false;
        };

    }, [refreshKey]);

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    if (loading) {
        return (
            <div className="doctor-loading">
                Cargando panel médico...
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="doctor-error">
                <h2>No se pudo cargar el panel</h2>
                <p>{error}</p>
                <button onClick={() => setRefreshKey(value => value + 1)}>
                    Reintentar
                </button>
            </div>
        );
    }

    const { doctor, summary, appointments } = data;

    return (
        <div className="doctor-layout">

            <aside className="doctor-sidebar">

                <div className="doctor-brand">
                    <span>✚</span>
                    <strong>MediConnect</strong>
                </div>

                <div className="doctor-profile-mini">
                    <div className="doctor-avatar">CR</div>

                    <div>
                        <strong>
                            Dr. {doctor.firstName} {doctor.lastName}
                        </strong>
                        <span>Médico</span>
                    </div>
                </div>

                <nav className="doctor-navigation">
                    <p className="doctor-nav-title">MENÚ PRINCIPAL</p>

                    <a className="doctor-nav-link active" href="#inicio">
                        <span>▦</span> Dashboard
                    </a>

                    <a className="doctor-nav-link" href="#horarios">
                        <span>◷</span> Mis horarios
                    </a>

                    <a className="doctor-nav-link" href="#citas">
                        <span>▣</span> Mis citas
                    </a>

                    <a className="doctor-nav-link" href="#pacientes">
                        <span>♙</span> Mis pacientes
                    </a>

                    <a className="doctor-nav-link" href="#perfil">
                        <span>◉</span> Mi perfil
                    </a>
                </nav>

                <div className="doctor-sidebar-footer">
                    <button onClick={handleLogout}>
                        ↪ Cerrar sesión
                    </button>
                </div>

            </aside>

            <main className="doctor-main" id="inicio">

                <header className="doctor-topbar">
                    <div>
                        <span className="doctor-breadcrumb">
                            MediConnect / Médico
                        </span>
                        <h1>Panel de control</h1>
                    </div>

                    <button
                        className="doctor-refresh"
                        onClick={() => setRefreshKey(value => value + 1)}
                    >
                        ↻ Actualizar
                    </button>
                </header>

                <section className="doctor-welcome">
                    <div>
                        <span>BIENVENIDO A MEDICONNECT</span>

                        <h2>
                            ¡Hola, Dr. {doctor.firstName}!
                        </h2>

                        <p>
                            Aquí puedes administrar tus citas y consultar
                            la actividad de tus pacientes.
                        </p>
                    </div>

                    <div className="doctor-welcome-icon">
                        ✚
                    </div>
                </section>

                <section className="doctor-statistics">

                    <article className="doctor-stat-card">
                        <span>Total de citas</span>
                        <strong>{summary.total}</strong>
                        <small>Registros históricos</small>
                    </article>

                    <article className="doctor-stat-card">
                        <span>Pendientes</span>
                        <strong>{summary.pending}</strong>
                        <small>Por atender</small>
                    </article>

                    <article className="doctor-stat-card">
                        <span>Confirmadas</span>
                        <strong>{summary.confirmed}</strong>
                        <small>Reservas confirmadas</small>
                    </article>

                    <article className="doctor-stat-card">
                        <span>Completadas</span>
                        <strong>{summary.completed}</strong>
                        <small>Atenciones finalizadas</small>
                    </article>

                    <article className="doctor-stat-card">
                        <span>Canceladas</span>
                        <strong>{summary.cancelled}</strong>
                        <small>Citas canceladas</small>
                    </article>

                    <article className="doctor-stat-card">
                        <span>No asistió</span>
                        <strong>{summary.noShow}</strong>
                        <small>Inasistencias registradas</small>
                    </article>

                </section>

                <DoctorAvailabilitySection />

                <section className="doctor-content-card" id="citas">

                    <div className="doctor-section-heading">
                        <div>
                            <h2>Mis citas médicas</h2>
                            <p>Reservas registradas en tu agenda.</p>
                        </div>

                        <span className="doctor-total-badge">
                            {appointments.length} registros
                        </span>
                    </div>

                    <div className="doctor-table-wrapper">

                        <table className="doctor-table">

                            <thead>
                                <tr>
                                    <th>Paciente</th>
                                    <th>Fecha y hora</th>
                                    <th>Motivo</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>

                            <tbody>

                                {appointments.map(appointment => (
                                    <tr key={appointment.id}>

                                        <td>
                                            <div className="doctor-patient">
                                                <div className="patient-avatar">
                                                    {appointment.patient.user.firstName.charAt(0)}
                                                </div>

                                                <div>
                                                    <strong>
                                                        {appointment.patient.user.firstName}{" "}
                                                        {appointment.patient.user.lastName}
                                                    </strong>

                                                    <span>
                                                        {appointment.patient.user.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            {formatDate(appointment.slot.startAt)}
                                        </td>

                                        <td>
                                            {appointment.reason || "No especificado"}
                                        </td>

                                        <td>
                                            <span className={`doctor-status status-${appointment.status.toLowerCase()}`}>
                                                {statusLabel(appointment.status)}
                                            </span>
                                        </td>

                                    </tr>
                                ))}

                                {appointments.length === 0 && (
                                    <tr>
                                        <td colSpan={4}>
                                            No tienes citas registradas.
                                        </td>
                                    </tr>
                                )}

                            </tbody>

                        </table>

                    </div>

                </section>

                <section className="doctor-content-card" id="pacientes">

                    <div className="doctor-section-heading">
                        <div>
                            <h2>Mis pacientes</h2>
                            <p>Pacientes que han reservado una cita contigo.</p>
                        </div>
                    </div>

                    <div className="doctor-patient-list">

                        {Array.from(
                            new Map(
                                appointments.map(appointment => [
                                    appointment.patient.user.email,
                                    appointment.patient.user
                                ])
                            ).values()
                        ).map(patient => (

                            <div className="doctor-patient-row" key={patient.email}>
                                <div className="patient-avatar">
                                    {patient.firstName.charAt(0)}
                                </div>

                                <div>
                                    <strong>
                                        {patient.firstName} {patient.lastName}
                                    </strong>

                                    <span>{patient.email}</span>
                                </div>
                            </div>

                        ))}

                        {appointments.length === 0 && (
                            <p>Aún no tienes pacientes registrados.</p>
                        )}

                    </div>

                </section>

                <section className="doctor-content-card" id="perfil">

                    <div className="doctor-section-heading">
                        <div>
                            <h2>Mi perfil profesional</h2>
                            <p>Información de tu cuenta médica.</p>
                        </div>
                    </div>

                    <div className="doctor-profile-details">
                        <div>
                            <span>Nombre completo</span>
                            <strong>
                                Dr. {doctor.firstName} {doctor.lastName}
                            </strong>
                        </div>

                        <div>
                            <span>Correo electrónico</span>
                            <strong>{doctor.email}</strong>
                        </div>

                        <div>
                            <span>Número de colegiatura registrado</span>
                            <strong>{doctor.licenseNumber}</strong>
                        </div>

                        <div>
                            <span>Tarifa de consulta</span>
                            <strong>{formatMoney(doctor.consultationFee)}</strong>
                        </div>

                        <div>
                            <span>Verificación profesional</span>
                            <strong>
                                {doctor.isVerified ? "Verificado" : "Pendiente"}
                            </strong>
                        </div>

                        <div>
                            <span>Biografía</span>
                            <strong>
                                {doctor.biography || "Sin biografía registrada"}
                            </strong>
                        </div>
                    </div>

                </section>

                <footer className="doctor-footer">
                    MediConnect © 2026 · Sistema de gestión de citas médicas
                </footer>

            </main>

        </div>
    );
}
