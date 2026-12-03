
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getMe,
    logout,
    type AuthUser
} from "../services/auth.service";

import {
    getDoctors,
    getSpecialties,
    getAvailability,
    bookAppointment,
    getMyAppointments,
    cancelAppointment,
    type Doctor,
    type Specialty,
    type AvailabilitySlot,
    type Appointment
} from "../services/appointments.service";

function formatDate(value: string) {
    return new Intl.DateTimeFormat("es-PE", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
}

function formatMoney(value: string | number) {
    return Number(value).toLocaleString("es-PE", {
        style: "currency",
        currency: "PEN"
    });
}

export default function DashboardPage() {
    const navigate = useNavigate();

    const [user, setUser] = useState<AuthUser | null>(null);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [specialties, setSpecialties] = useState<Specialty[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);

    const [selectedSpecialty, setSelectedSpecialty] = useState("all");
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
    const [selectedSlot, setSelectedSlot] = useState("");

    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function loadAppointments() {
        const data = await getMyAppointments();
        setAppointments(data);
    }

    

    
useEffect(() => {
    let active = true;

    Promise.all([
        getMe(),
        getDoctors(),
        getSpecialties(),
        getMyAppointments()
    ])
        .then(([currentUser, doctorData, specialtyData, appointmentData]) => {
            if (!active) return;

            setUser(currentUser);
            setDoctors(doctorData);
            setSpecialties(specialtyData);
            setAppointments(appointmentData);
        })
        .catch(err => {
            if (!active) return;

            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudieron cargar los datos"
            );

            if (!sessionStorage.getItem("mediconnect_token")) {
                navigate("/login", { replace: true });
            }
        })
        .finally(() => {
            if (active) {
                setLoading(false);
            }
        });

    return () => {
        active = false;
    };
}, [navigate]);


    async function handleSelectDoctor(doctor: Doctor) {
        setSelectedDoctor(doctor);
        setSelectedSlot("");
        setSlots([]);
        setError("");
        setSuccess("");

        try {
            const data = await getAvailability(doctor.id);
            setSlots(data);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudieron consultar los horarios"
            );
        }
    }

    async function handleBooking() {
        if (!selectedSlot) {
            setError("Selecciona un horario disponible.");
            return;
        }

        setSubmitting(true);
        setError("");
        setSuccess("");

        try {
            await bookAppointment(selectedSlot, reason);

            setSuccess("¡Tu cita médica ha sido reservada correctamente!");

            setSelectedSlot("");
            setReason("");

            await Promise.all([
                loadAppointments(),
                selectedDoctor
                    ? handleSelectDoctor(selectedDoctor)
                    : Promise.resolve()
            ]);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo realizar la reserva"
            );

            if (selectedDoctor) {
                const updatedSlots = await getAvailability(
                    selectedDoctor.id
                );

                setSlots(updatedSlots);
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleCancel(id: string) {
        const confirmed = window.confirm(
            "¿Estás seguro de que deseas cancelar esta cita?"
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            await cancelAppointment(id);

            setSuccess("La cita fue cancelada correctamente.");

            await Promise.all([
                loadAppointments(),
                selectedDoctor
                    ? handleSelectDoctor(selectedDoctor)
                    : Promise.resolve()
            ]);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo cancelar la cita"
            );
        }
    }

    function handleLogout() {
        logout();
        navigate("/login");
    }

    const filteredDoctors = doctors.filter(doctor => {
        if (selectedSpecialty === "all") return true;

        return doctor.specialties.some(
            item => item.specialty.id === selectedSpecialty
        );
    });

    if (loading) {
        return <div className="loading">Cargando MediConnect...</div>;
    }

    return (
        <main className="dashboard-container">

            <header className="dashboard-header">
                <div className="brand">
                    <span className="brand-icon">✚</span>
                    <strong>MediConnect</strong>
                </div>

                <div className="header-user">
                    <span>{user?.firstName}</span>
                    <button onClick={handleLogout}>
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <section className="welcome-section">
                <p>Panel del paciente</p>

                <h1>
                    ¡Hola, {user?.firstName}!
                </h1>

                <p>
                    Encuentra especialistas y reserva tu próxima cita médica.
                </p>
            </section>

            {error && (
                <div className="alert-error">{error}</div>
            )}

            {success && (
                <div className="alert-success">{success}</div>
            )}

            <section className="booking-section">

                <div className="section-heading">
                    <div>
                        <h2>Encuentra a tu médico</h2>
                        <p>Selecciona una especialidad y conoce nuestros profesionales.</p>
                    </div>
                    <span className="section-icon">🩺</span>
                </div>

                <label className="filter-label">
                    Filtrar por especialidad
                </label>

                <select
                    className="specialty-select"
                    value={selectedSpecialty}
                    onChange={e => setSelectedSpecialty(e.target.value)}
                >
                    <option value="all">Todas las especialidades</option>

                    {specialties.map(specialty => (
                        <option key={specialty.id} value={specialty.id}>
                            {specialty.name}
                        </option>
                    ))}
                </select>

                <div className="doctor-grid">

                    {filteredDoctors.map(doctor => (
                        <article className="doctor-card" key={doctor.id}>

                            <div className="doctor-avatar">🩺</div>

                            <h3>
                                Dr. {doctor.user.firstName} {doctor.user.lastName}
                            </h3>

                            <div className="doctor-specialties">
                                {doctor.specialties.map(item => (
                                    <span key={item.specialty.id}>
                                        {item.specialty.name}
                                    </span>
                                ))}
                            </div>

                            <p>
                                {doctor.biography || "Profesional médico de MediConnect"}
                            </p>

                            <strong className="doctor-price">
                                {formatMoney(doctor.consultationFee)}
                            </strong>

                            <button
                                className="primary-button"
                                onClick={() => handleSelectDoctor(doctor)}
                            >
                                Ver horarios
                            </button>

                        </article>
                    ))}

                    {filteredDoctors.length === 0 && (
                        <p>No se encontraron médicos en esta especialidad.</p>
                    )}

                </div>
            </section>

            {selectedDoctor && (
                <section className="availability-section">

                    <div className="section-heading">
                        <div>
                            <h2>Horarios disponibles</h2>
                            <p>
                                Dr. {selectedDoctor.user.firstName}{" "}
                                {selectedDoctor.user.lastName}
                            </p>
                        </div>

                        <button
                            className="secondary-button"
                            onClick={() => {
                                setSelectedDoctor(null);
                                setSlots([]);
                                setSelectedSlot("");
                            }}
                        >
                            Cerrar
                        </button>
                    </div>

                    <div className="slot-grid">

                        {slots.map(slot => (
                            <button
                                key={slot.id}
                                className={`slot-button ${
                                    selectedSlot === slot.id ? "selected" : ""
                                }`}
                                onClick={() => setSelectedSlot(slot.id)}
                            >
                                <strong>{formatDate(slot.startAt)}</strong>
                                <span>
                                    Hasta {new Intl.DateTimeFormat("es-PE", {
                                        hour: "2-digit",
                                        minute: "2-digit"
                                    }).format(new Date(slot.endAt))}
                                </span>
                            </button>
                        ))}

                        {slots.length === 0 && (
                            <p>No hay horarios disponibles actualmente.</p>
                        )}

                    </div>

                    {slots.length > 0 && (
                        <div className="booking-form">

                            <label>Motivo de consulta</label>

                            <textarea
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                placeholder="Describe brevemente el motivo de tu consulta..."
                                maxLength={500}
                                rows={3}
                            />

                            <button
                                className="primary-button"
                                disabled={!selectedSlot || submitting}
                                onClick={handleBooking}
                            >
                                {submitting
                                    ? "Procesando reserva..."
                                    : "Confirmar cita médica"}
                            </button>

                        </div>
                    )}

                </section>
            )}

            <section className="appointments-section">

                <div className="section-heading">
                    <div>
                        <h2>Mis citas médicas</h2>
                        <p>Consulta el historial de tus reservas.</p>
                    </div>
                    <span className="section-icon">📅</span>
                </div>

                <div className="appointments-list">

                    {appointments.map(appointment => (
                        <article className="appointment-card" key={appointment.id}>

                            <div>
                                <h3>
                                    Dr. {appointment.slot.doctor.user.firstName}{" "}
                                    {appointment.slot.doctor.user.lastName}
                                </h3>

                                <p>
                                    {formatDate(appointment.slot.startAt)}
                                </p>

                                <p>
                                    Motivo: {appointment.reason || "No especificado"}
                                </p>
                            </div>

                            <div className="appointment-actions">

                                <span className={`status status-${appointment.status.toLowerCase()}`}>
                                    {appointment.status}
                                </span>

                                {["PENDING", "CONFIRMED"].includes(appointment.status) && (
                                    <button
                                        className="cancel-button"
                                        onClick={() => handleCancel(appointment.id)}
                                    >
                                        Cancelar cita
                                    </button>
                                )}

                            </div>

                        </article>
                    ))}

                    {appointments.length === 0 && (
                        <div className="empty-state">
                            <span>📅</span>
                            <h3>Aún no tienes citas médicas</h3>
                            <p>Selecciona un médico para realizar tu primera reserva.</p>
                        </div>
                    )}

                </div>

            </section>

        </main>
    );
}
