"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function AdminLoginForm() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      window.location.assign("/admin/bookings");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <a className="brand" href="/" aria-label="Fairway home">
        <span className="brand-mark" aria-hidden="true">⚑</span>
        <span>fairway<span className="brand-period">.</span></span>
      </a>
      <form className="admin-login-card" onSubmit={submit}>
        <p className="eyebrow">PRIVATE ADMIN</p>
        <h1>Welcome back.</h1>
        <p>Enter your admin passcode to manage lesson requests and your tracker.</p>
        <label className="field-label" htmlFor="admin-passcode">Passcode</label>
        <input
          id="admin-passcode"
          className="date-input"
          type="password"
          value={passcode}
          onChange={(event) => setPasscode(event.target.value)}
          autoComplete="current-password"
          required
        />
        <button className="button button-green booking-submit" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Open admin"}
        </button>
        {error && <p className="admin-error" role="alert">{error}</p>}
      </form>
    </main>
  );
}
