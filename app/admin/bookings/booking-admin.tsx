"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Booking = {
  id: string;
  date: string;
  start_time: string;
  lesson_type: string;
  lesson_label: string;
  price: number;
  minutes: number;
  student_name: string;
  email: string;
  phone: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
};

type LessonType = { key: string; label: string; price: number; minutes: number; active: number };
type BlockedSlot = { id: string; date: string; start_time: string; reason: string };

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function toDisplayTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

function scheduleTimes(date: string) {
  if (!date) return [];
  const day = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const start = day === 0 || day === 6 ? 8 * 60 : 16 * 60;
  const end = day === 0 || day === 6 ? 17 * 60 : 18 * 60;
  return Array.from({ length: (end - start) / 30 }, (_, index) => {
    const time = start + index * 30;
    return `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`;
  });
}

async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

export default function BookingAdmin() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [lessonTypes, setLessonTypes] = useState<LessonType[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [blockDate, setBlockDate] = useState(localDate);
  const [blockTime, setBlockTime] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [bookingData, typeData] = await Promise.all([
        requestJson("/api/admin/bookings"),
        requestJson("/api/admin/lesson-types"),
      ]);
      setBookings(bookingData.bookings);
      setLessonTypes(typeData.lessonTypes);
      setPrices(Object.fromEntries(typeData.lessonTypes.map((type: LessonType) => [type.key, String(type.price)])));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Admin data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshBlocks = useCallback(async () => {
    if (!blockDate) return;
    try {
      const data = await requestJson(`/api/admin/slots?date=${encodeURIComponent(blockDate)}`);
      setBlockedSlots(data.slots);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Blocked times could not be loaded.");
    }
  }, [blockDate]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void refreshBlocks();
    setBlockTime("");
  }, [refreshBlocks]);

  const times = useMemo(() => scheduleTimes(blockDate), [blockDate]);

  async function changeStatus(booking: Booking, status: "confirmed" | "cancelled") {
    setBusyId(booking.id);
    setError("");
    setMessage("");
    try {
      await requestJson(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setMessage(status === "confirmed" ? "Booking confirmed." : "Booking cancelled.");
      await refresh();
      await refreshBlocks();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking status could not be updated.");
    } finally {
      setBusyId("");
    }
  }

  async function logLesson(booking: Booking) {
    setBusyId(booking.id);
    setError("");
    setMessage("");
    try {
      const result = await requestJson(`/api/admin/bookings/${booking.id}/log-lesson`, { method: "POST" });
      setMessage(result.alreadyLogged ? "This booking was already linked to the tracker." : "Lesson added to the tracker.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The lesson could not be logged.");
    } finally {
      setBusyId("");
    }
  }

  async function savePrice(key: string) {
    const price = Number(prices[key]);
    setBusyId(`price-${key}`);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/lesson-types", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, price }),
      });
      setMessage("Lesson price saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Price could not be saved.");
    } finally {
      setBusyId("");
    }
  }

  async function addBlockedSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: blockDate, startTime: blockTime, reason: blockReason }),
      });
      setMessage("Time blocked.");
      setBlockReason("");
      await refreshBlocks();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Time could not be blocked.");
    }
  }

  async function removeBlockedSlot(id: string) {
    try {
      await requestJson(`/api/admin/slots/${id}`, { method: "DELETE" });
      setMessage("Blocked time removed.");
      await refreshBlocks();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Blocked time could not be removed.");
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.assign("/admin");
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a className="brand" href="/" aria-label="Fairway home"><span className="brand-mark" aria-hidden="true">⚑</span><span>fairway<span className="brand-period">.</span></span></a>
        <nav className="admin-nav" aria-label="Admin">
          <a className="active" href="/admin/bookings">Bookings</a>
          <a href="/admin/tracker">Business tracker</a>
        </nav>
        <button className="admin-logout" type="button" onClick={logout}>Sign out</button>
      </header>
      <div className="admin-content">
        <div className="admin-title-row">
          <div><p className="eyebrow">PRIVATE ADMIN</p><h1>Bookings & availability</h1><p>Manage lesson requests, your schedule, and public prices.</p></div>
          <button className="admin-secondary-button" type="button" onClick={() => void refresh()}>Refresh</button>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {message && <p className="admin-success" role="status">{message}</p>}

        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Booking requests</h2><p>New requests hold their time until cancelled.</p></div><span className="admin-count">{bookings.filter((booking) => booking.status === "pending").length} pending</span></div>
          {loading ? <p className="admin-muted">Loading bookings…</p> : bookings.length === 0 ? <p className="admin-muted">No booking requests yet.</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Date & time</th><th>Student</th><th>Lesson</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td><strong>{booking.date}</strong><small>{toDisplayTime(booking.start_time)} PT · {booking.minutes} min</small></td>
                      <td><strong>{booking.student_name}</strong><small><a href={`mailto:${booking.email}`}>{booking.email}</a>{booking.phone && <span>{booking.phone}</span>}</small>{booking.notes && <small className="admin-row-note">{booking.notes}</small>}</td>
                      <td>{booking.lesson_label}</td>
                      <td>${booking.price}</td>
                      <td><span className={`admin-status status-${booking.status}`}>{booking.status}</span></td>
                      <td className="admin-actions">
                        {booking.status === "pending" && <button type="button" disabled={busyId === booking.id} onClick={() => void changeStatus(booking, "confirmed")}>Confirm</button>}
                        {booking.status === "confirmed" && <button type="button" disabled={busyId === booking.id} onClick={() => void logLesson(booking)}>Log this lesson</button>}
                        {booking.status !== "cancelled" && <button className="danger-action" type="button" disabled={busyId === booking.id} onClick={() => void changeStatus(booking, "cancelled")}>Cancel</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="admin-two-column">
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Block a time</h2><p>Blocked times no longer appear as bookable.</p></div></div>
            <form className="admin-block-form" onSubmit={addBlockedSlot}>
              <label className="field-label" htmlFor="block-date">Date</label>
              <input id="block-date" className="date-input" type="date" min={localDate()} value={blockDate} onChange={(event) => setBlockDate(event.target.value)} required />
              <label className="field-label" htmlFor="block-time">Start time (PT)</label>
              <select id="block-time" className="date-input" value={blockTime} onChange={(event) => setBlockTime(event.target.value)} required>
                <option value="">Choose a time</option>
                {times.map((time) => <option value={time} key={time}>{toDisplayTime(time)}</option>)}
              </select>
              <label className="field-label" htmlFor="block-reason">Reason (optional)</label>
              <input id="block-reason" className="date-input" value={blockReason} onChange={(event) => setBlockReason(event.target.value)} maxLength={200} />
              <button className="button button-green" type="submit" disabled={!blockTime}>Block this 30-minute slot</button>
            </form>
            <div className="blocked-list">
              <h3>Blocked on {blockDate || "selected date"}</h3>
              {blockedSlots.length === 0 ? <p className="admin-muted">No blocked times.</p> : blockedSlots.map((slot) => (
                <div className="blocked-row" key={slot.id}><span><strong>{toDisplayTime(slot.start_time)}</strong>{slot.reason && <small>{slot.reason}</small>}</span><button type="button" className="danger-action" onClick={() => void removeBlockedSlot(slot.id)}>Unblock</button></div>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Public lesson prices</h2><p>Changes apply to new booking requests.</p></div></div>
            <div className="admin-price-list">
              {lessonTypes.map((type) => (
                <div className="admin-price-row" key={type.key}>
                  <label htmlFor={`price-${type.key}`}>{type.label}</label>
                  <div><span>$</span><input id={`price-${type.key}`} type="number" min="0" max="10000" step="0.01" value={prices[type.key] ?? ""} onChange={(event) => setPrices({ ...prices, [type.key]: event.target.value })} /></div>
                  <button type="button" disabled={busyId === `price-${type.key}`} onClick={() => void savePrice(type.key)}>Save</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
