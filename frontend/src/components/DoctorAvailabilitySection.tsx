
import {
    useCallback,
    useEffect,
    useState,
    type FormEvent
} from "react";

import {
    getDoctorAvailability,
    createDoctorAvailability,
    updateDoctorAvailabilityStatus,
    type DoctorAvailabilitySlot,
    type AvailabilityStatus
} from "../services/doctor-availability.service";

import "./DoctorAvailabilitySection.css";

function formatTime(value: string) {
    return new Intl.DateTimeFormat("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Lima"
    }).format(new Date(value));
}

function formatDay(value: string) {
    return new Intl.DateTimeFormat("es-PE", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/Lima"
    }).format(new Date(value));
}


function localInputValue(date: Date) {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Lima",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(date);

    const get = (type: string) =>
        parts.find(part => part.type === type)?.value ?? "";

    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}


function parseLimaDateTime(value: string): Date {
    const normalized = value.length === 16
        ? `${value}:00`
        : value;

    return new Date(`${normalized}-05:00`);
}


function getDateKey(value: string) {
    const parts = new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone: "America/Lima"
    }).formatToParts(new Date(value));

    const year = parts.find(p => p.type === "year")?.value;
    const month = parts.find(p => p.type === "month")?.value;
    const day = parts.find(p => p.type === "day")?.value;

    return `${year}-${month}-${day}`;
}

function statusLabel(status: AvailabilityStatus) {
    const labels = {
        AVAILABLE: "Disponible",
        BOOKED: "Reservado",
        BLOCKED: "Bloqueado"
    };

    return labels[status];
}

export default function DoctorAvailabilitySection() {
    const [slots, setSlots] = useState<DoctorAvailabilitySlot[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updatingId, setUpdatingId] = useState("");

    const [startAt, setStartAt] = useState("");
    const [endAt, setEndAt] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    
    const loadSlots = useCallback(async () => {
        try {
            // Primero esperamos la respuesta del servidor.
            const result = await getDoctorAvailability();

        setSlots(result);
        setError("");

    } catch (err) {
        setError(
            err instanceof Error
                ? err.message
                : "No se pudieron cargar los horarios"
        );
    } finally {
        setLoading(false);
    }
}, []);


useEffect(() => {
    let cancelled = false;

    getDoctorAvailability()
        .then(result => {
            if (cancelled) return;

            setSlots(result);
            setError("");
        })
        .catch(err => {
            if (cancelled) return;

            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudieron cargar los horarios"
            );
        })
        .finally(() => {
            if (!cancelled) {
                setLoading(false);
            }
        });

    return () => {
        cancelled = true;
    };
}, []);



    async function handleCreate(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!startAt || !endAt) {
            setError("Completa la fecha y las horas.");
            return;
        }

        const start = parseLimaDateTime(startAt);
        const end = parseLimaDateTime(endAt);

        if (start <= new Date()) {
            setError("No puedes registrar horarios pasados.");
            return;
        }

        if (end <= start) {
            setError("La hora de finalización debe ser posterior al inicio.");
            return;
        }

        setSaving(true);

        try {
            await createDoctorAvailability(
                start.toISOString(),
                end.toISOString()
            );

            setSuccess("Horario registrado correctamente.");

            setStartAt("");
            setEndAt("");

            await loadSlots();

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo registrar el horario"
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleStatusChange(
        slot: DoctorAvailabilitySlot,
        status: "AVAILABLE" | "BLOCKED"
    ) {
        setError("");
        setSuccess("");
        setUpdatingId(slot.id);

        try {
            await updateDoctorAvailabilityStatus(
                slot.id,
                status
            );

            setSuccess(
                status === "BLOCKED"
                    ? "Horario bloqueado correctamente."
                    : "Horario habilitado correctamente."
            );

            await loadSlots();

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "No se pudo actualizar el horario"
            );
        } finally {
            setUpdatingId("");
        }
    }

    // Agrupar horarios por día.
    const groups = slots.reduce<
        { key: string; label: string; slots: DoctorAvailabilitySlot[] }[]
    >((result, slot) => {
        const key = getDateKey(slot.startAt);

        let group = result.find(item => item.key === key);

        if (!group) {
            group = {
                key,
                label: formatDay(slot.startAt),
                slots: []
            };

            result.push(group);
        }

        group.slots.push(slot);

        return result;
    }, []);

    const availableCount = slots.filter(
        slot => slot.status === "AVAILABLE"
    ).length;

    const bookedCount = slots.filter(
        slot => slot.status === "BOOKED"
    ).length;

    const blockedCount = slots.filter(
        slot => slot.status === "BLOCKED"
    ).length;

    return (
        <section
            className="doctor-content-card doctor-availability-card"
            id="horarios"
        >
            <div className="doctor-section-heading">
                <div>
                    <h2>Gestión de horarios</h2>
                    <p>
                        Administra tu disponibilidad para las consultas médicas.
                    </p>
                </div>

                <button
                    type="button"
                    className="availability-refresh"
                    disabled={loading}
                    onClick={() => {
                     setLoading(true);
                     void loadSlots();
                    }}
                >
                    ↻ Actualizar
                </button>
            </div>

            {/* Resumen de disponibilidad */}
            <div className="availability-summary">

                <article className="availability-summary-item available">
                    <span>Disponibles</span>
                    <strong>{availableCount}</strong>
                </article>

                <article className="availability-summary-item booked">
                    <span>Reservados</span>
                    <strong>{bookedCount}</strong>
                </article>

                <article className="availability-summary-item blocked">
                    <span>Bloqueados</span>
                    <strong>{blockedCount}</strong>
                </article>

            </div>

            {/* Formulario para crear horarios */}
            <div className="availability-create-card">

                <div className="availability-create-heading">
                    <h3>Registrar nuevo horario</h3>
                    <p>
                        Selecciona cuándo estarás disponible para atender.
                    </p>
                </div>

                <form
                    className="availability-form"
                    onSubmit={handleCreate}
                >
                    <div className="availability-field">
                        <label htmlFor="slot-start">
                            Fecha y hora de inicio
                        </label>

                        <input
                            id="slot-start"
                            type="datetime-local"
                            value={startAt}
                            min={localInputValue(new Date())}
                            step={1800}
                            onChange={e => setStartAt(e.target.value)}
                            required
                        />
                    </div>

                    <div className="availability-field">
                        <label htmlFor="slot-end">
                            Fecha y hora de finalización
                        </label>

                        <input
                            id="slot-end"
                            type="datetime-local"
                            value={endAt}
                            min={startAt || localInputValue(new Date())}
                            step={1800}
                            onChange={e => setEndAt(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="availability-create-button"
                        disabled={saving}
                    >
                        {saving ? "Registrando..." : "+ Registrar horario"}
                    </button>
                </form>
            </div>

            {/* Mensajes */}
            {error && (
                <div className="availability-message error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="availability-message success" role="status">
                    {success}
                </div>
            )}

            {/* Agenda */}
            <div className="availability-agenda">

                <div className="availability-agenda-heading">
                    <div>
                        <h3>Mi agenda de disponibilidad</h3>
                        <p>
                            Consulta y administra tus próximos turnos.
                        </p>
                    </div>

                    <span>{slots.length} horarios</span>
                </div>

                {loading ? (
                    <p className="availability-empty">
                        Cargando horarios...
                    </p>
                ) : slots.length === 0 ? (
                    <div className="availability-empty">
                        <span>▦</span>
                        <strong>No tienes horarios registrados.</strong>
                        <p>Registra tu primer horario para comenzar.</p>
                    </div>
                ) : (
                    groups.map(group => (
                        <div
                            className="availability-day-group"
                            key={group.key}
                        >
                            <h4>{group.label}</h4>

                            <div className="availability-slot-list">

                                {group.slots.map(slot => (
                                    <article
                                        className="availability-slot"
                                        key={slot.id}
                                    >
                                        <div className="availability-slot-time">
                                            <strong>
                                                {formatTime(slot.startAt)}
                                            </strong>

                                            <span>
                                                hasta {formatTime(slot.endAt)}
                                            </span>
                                        </div>

                                        <span
                                            className={`availability-status ${slot.status.toLowerCase()}`}
                                        >
                                            {statusLabel(slot.status)}
                                        </span>

                                        {slot.status === "BOOKED" ? (
                                            <span className="availability-protected">
                                                Cita reservada
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                className={
                                                    slot.status === "AVAILABLE"
                                                        ? "availability-block-button"
                                                        : "availability-enable-button"
                                                }
                                                disabled={updatingId !== ""}
                                                onClick={() => void handleStatusChange(
                                                    slot,
                                                    slot.status === "AVAILABLE"
                                                        ? "BLOCKED"
                                                        : "AVAILABLE"
                                                )}
                                            >
                                                {updatingId === slot.id
                                                    ? "Actualizando..."
                                                    : slot.status === "AVAILABLE"
                                                        ? "Bloquear"
                                                        : "Habilitar"}
                                            </button>
                                        )}
                                    </article>
                                ))}

                            </div>
                        </div>
                    ))
                )}

            </div>

        </section>
    );
}
