"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  calculateTracker,
  formatHours,
  formatMoney,
} from "@/lib/tracker-calculations";
import { costCategories, lessonTypes, paymentMethods } from "@/lib/tracker-options";
import type { TrackerCost, TrackerData, TrackerLesson } from "@/lib/tracker-types";

type LessonForm = {
  date: string;
  student: string;
  type: string;
  price: string;
  minutes: string;
  paid: boolean;
  method: string;
  notes: string;
};

type CostForm = {
  date: string;
  category: string;
  amount: string;
  note: string;
};

const emptyData: TrackerData = { lessons: [], costs: [] };
const lessonTypeLabels = new Map<string, string>(lessonTypes.map((lessonType) => [lessonType.key, lessonType.label]));

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function initialLessonForm(): LessonForm {
  return {
    date: localDate(),
    student: "",
    type: "60",
    price: "50",
    minutes: "60",
    paid: true,
    method: "Venmo",
    notes: "",
  };
}

function initialCostForm(): CostForm {
  return { date: localDate(), category: "Range balls", amount: "", note: "" };
}

function displayDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label className="tracker-field" htmlFor={htmlFor}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function TrackerDashboard() {
  const [data, setData] = useState<TrackerData>(emptyData);
  const [lessonForm, setLessonForm] = useState<LessonForm>(initialLessonForm);
  const [costForm, setCostForm] = useState<CostForm>(initialCostForm);
  const [editingLessonId, setEditingLessonId] = useState("");
  const [editingCostId, setEditingCostId] = useState("");
  const [filter, setFilter] = useState<"all" | "month" | "unpaid">("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [backupText, setBackupText] = useState("");
  const [restoreText, setRestoreText] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [exampleBusy, setExampleBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const result = await requestJson("/api/admin/tracker/data");
      setData(result);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tracker data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    setBackupText(JSON.stringify({ lessons: data.lessons, costs: data.costs }));
  }, [data]);

  const today = localDate();
  const thisMonth = today.slice(0, 7);
  const metrics = useMemo(
    () => calculateTracker(data.lessons, data.costs, today),
    [data, today],
  );
  const sortedLessons = useMemo(
    () => [...data.lessons].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)),
    [data.lessons],
  );
  const filteredLessons = useMemo(
    () =>
      sortedLessons.filter((lesson) => {
        if (filter === "month") return lesson.date.startsWith(thisMonth);
        if (filter === "unpaid") return !lesson.paid;
        return true;
      }),
    [filter, sortedLessons, thisMonth],
  );
  const exampleRowsExist = data.lessons.some((lesson) => lesson.id.startsWith("ex-")) ||
    data.costs.some((cost) => cost.id.startsWith("ex-"));
  const hasData = data.lessons.length > 0 || data.costs.length > 0;

  async function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/tracker/lessons", {
        method: editingLessonId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lessonForm, id: editingLessonId || undefined }),
      });
      setMessage(editingLessonId ? "Lesson changes saved." : "Lesson added.");
      setLessonForm(initialLessonForm());
      setEditingLessonId("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The lesson could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/tracker/costs", {
        method: editingCostId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...costForm, id: editingCostId || undefined }),
      });
      setMessage(editingCostId ? "Cost changes saved." : "Cost added.");
      setCostForm(initialCostForm());
      setEditingCostId("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The cost could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function chooseLessonType(type: string) {
    const selected = lessonTypes.find((lessonType) => lessonType.key === type) ?? lessonTypes[1];
    setLessonForm((current) => ({
      ...current,
      type: selected.key,
      price: String(selected.price),
      minutes: String(selected.minutes),
      ...(selected.key === "packuse"
        ? { paid: true, method: "Package credit" }
        : current.method === "Package credit"
          ? { method: "Venmo" }
          : {}),
    }));
  }

  function editLesson(lesson: TrackerLesson) {
    setEditingLessonId(lesson.id);
    setLessonForm({
      date: lesson.date,
      student: lesson.student,
      type: lesson.type,
      price: String(lesson.price),
      minutes: String(lesson.minutes),
      paid: lesson.paid,
      method: lesson.method,
      notes: lesson.notes,
    });
    document.getElementById("lesson-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function editCost(cost: TrackerCost) {
    setEditingCostId(cost.id);
    setCostForm({ date: cost.date, category: cost.category, amount: String(cost.amount), note: cost.note });
    document.getElementById("cost-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function deleteLesson(lesson: TrackerLesson) {
    setError("");
    setMessage("");
    try {
      await requestJson(`/api/admin/tracker/lessons?id=${encodeURIComponent(lesson.id)}`, { method: "DELETE" });
      if (editingLessonId === lesson.id) {
        setEditingLessonId("");
        setLessonForm(initialLessonForm());
      }
      setMessage("Lesson deleted.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The lesson could not be deleted.");
    }
  }

  async function deleteCost(cost: TrackerCost) {
    setError("");
    setMessage("");
    try {
      await requestJson(`/api/admin/tracker/costs?id=${encodeURIComponent(cost.id)}`, { method: "DELETE" });
      if (editingCostId === cost.id) {
        setEditingCostId("");
        setCostForm(initialCostForm());
      }
      setMessage("Cost deleted.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The cost could not be deleted.");
    }
  }

  async function loadExamples() {
    setExampleBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/tracker/examples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: today }),
      });
      setMessage("Example rows loaded.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Example rows could not be loaded.");
    } finally {
      setExampleBusy(false);
    }
  }

  async function clearExamples() {
    setExampleBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/tracker/examples", { method: "DELETE" });
      setMessage("Example rows cleared.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Example rows could not be cleared.");
    } finally {
      setExampleBusy(false);
    }
  }

  async function restoreBackup() {
    setBusy(true);
    setError("");
    setMessage("");
    let parsed: unknown;
    try {
      parsed = JSON.parse(restoreText);
    } catch {
      setError("That didn't look like a backup from this page. Copy the whole Full backup block and paste it again.");
      setBusy(false);
      return;
    }
    try {
      const result = await requestJson("/api/admin/tracker/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      setMessage(result.message);
      setRestoreText("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The backup could not be restored.");
    } finally {
      setBusy(false);
    }
  }

  async function clearAll() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/admin/tracker/backup", { method: "DELETE" });
      setConfirmClear(false);
      setMessage("All lesson and cost entries were deleted.");
      setLessonForm(initialLessonForm());
      setCostForm(initialCostForm());
      setEditingLessonId("");
      setEditingCostId("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The tracker could not be cleared.");
    } finally {
      setBusy(false);
    }
  }

  async function copyBackup() {
    try {
      await navigator.clipboard.writeText(backupText);
      setMessage("Full backup copied.");
      setError("");
    } catch {
      setError("Copy was unavailable. Select the Full backup text and copy it manually.");
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.assign("/admin");
  }

  const maxChartValue = Math.max(
    1,
    ...metrics.months.flatMap((month) => [month.revenue, month.costs]),
  );

  return (
    <main className="admin-page tracker-page">
      <header className="admin-header">
        <a className="brand" href="/" aria-label="Fairway home"><span className="brand-mark" aria-hidden="true">⚑</span><span>fairway<span className="brand-period">.</span></span></a>
        <nav className="admin-nav" aria-label="Admin">
          <a href="/admin/bookings">Bookings</a>
          <a className="active" href="/admin/tracker">Business tracker</a>
        </nav>
        <button className="admin-logout" type="button" onClick={logout}>Sign out</button>
      </header>
      <div className="tracker-content">
        <div className="tracker-hero">
          <p className="eyebrow">YOUR PRIVATE BUSINESS SYSTEM</p>
          <h1>Golf Lessons: How It Runs + Tracker</h1>
          <p>The step-by-step system for running your lessons, plus a tracker where you log every lesson, student, payment and cost to see what you&apos;re really making.</p>
        </div>
        <nav className="tracker-toc" aria-label="Tracker sections">
          <a href="#process">How the business runs</a>
          <a href="#rhythm">Your weekly rhythm</a>
          <a href="#money">Money at a glance</a>
          <a href="#lessons">Log a lesson</a>
          <a href="#students">Students</a>
          <a href="#costs">Costs</a>
          <a href="#backup">Back up your data</a>
        </nav>
        {error && <p className="admin-error tracker-feedback" role="alert">{error}</p>}
        {message && <p className="admin-success tracker-feedback" role="status">{message}</p>}
        {loading && <p className="admin-muted tracker-feedback">Loading your saved tracker…</p>}

        <section className="tracker-section" id="process">
          <div className="tracker-section-heading"><span>01</span><div><h2>How the business runs</h2><p>The 10-step operating guide</p></div></div>
          <ol className="process-list">
            <li><strong>Get a student.</strong> Word of mouth, family friends, school, the range. Every new student who came from a referral earns the referrer a $15 credit.</li>
            <li><strong>Book the time.</strong> Offer a slot inside Mon–Fri 4–6pm or Sat–Sun 8am–5pm PT. Pick the lesson type from the price list (1-hr is $50).</li>
            <li><strong>Confirm in writing.</strong> Text the day, time, place, lesson type, price, how to pay (Venmo, Zelle, Apple Pay or cash), and that range/greens fees are separate.</li>
            <li><strong>Before the lesson.</strong> Day-before reminder text. Check the weather: weather reschedules are always free; otherwise 24 hours&apos; notice to move it.</li>
            <li><strong>Teach.</strong> Warm up, pick one or two things to fix, drill them, end with one thing to practice before next time. Jot a quick note.</li>
            <li><strong>Get paid.</strong> Collect right after the lesson, or mark it unpaid so you remember. Package lessons use a credit instead.</li>
            <li><strong>Log it here.</strong> Add the lesson in Log a lesson below: date, student, type, paid or not, method, and your note. Log any costs the same day.</li>
            <li><strong>Follow up and rebook.</strong> Send their practice tip and offer the next slot before they leave. Pitch the Starter 4-Pack ($180) after a first lesson.</li>
            <li><strong>Track packages.</strong> When someone buys a pack, log the purchase. Each lesson after that is a Package lesson. The Students table shows the credits left.</li>
            <li><strong>Weekly money check.</strong> Every Sunday: look at Money at a glance, chase anything unpaid, check costs, and back up your data.</li>
          </ol>
        </section>

        <section className="tracker-section" id="rhythm">
          <div className="tracker-section-heading"><span>02</span><div><h2>Your weekly rhythm</h2><p>A reliable routine that keeps the business moving</p></div></div>
          <dl className="rhythm-list">
            <div><dt>School days</dt><dd>Class 8:30am–3:15pm PT; lessons 4–6pm (up to two 1-hr lessons a day)</dd></div>
            <div><dt>Weekends</dt><dd>8am–5pm PT, your best days for 90-min lessons, clinics and 9-hole playing lessons</dd></div>
            <div><dt>Night before</dt><dd>Send reminder texts and check the forecast</dd></div>
            <div><dt>Right after each lesson</dt><dd>Get paid, log the lesson, offer the next slot</dd></div>
            <div><dt>Sunday</dt><dd>Weekly money check, chase unpaid, back up the tracker</dd></div>
          </dl>
        </section>

        <section className="tracker-section" id="money">
          <div className="tracker-section-heading"><span>03</span><div><h2>Money at a glance</h2><p>Revenue counts only money you&apos;ve received; unpaid lessons are tracked separately until they&apos;re paid.</p></div></div>
          <div className="metric-grid">
            <article><span>Revenue (paid)</span><strong>{formatMoney(metrics.revenue)}</strong><small>Received from lessons and packs</small></article>
            <article><span>Costs</span><strong>{formatMoney(metrics.costs)}</strong><small>All logged business costs</small></article>
            <article className={metrics.profit < 0 ? "metric-warning" : ""}><span>Profit</span><strong>{formatMoney(metrics.profit)}</strong><small>Paid revenue minus costs</small></article>
            <article className={metrics.unpaid > 0 ? "metric-warning" : ""}><span>Unpaid balance</span><strong>{formatMoney(metrics.unpaid)}</strong><small>Follow up when you can</small></article>
            <article><span>Lessons this month</span><strong>{metrics.lessonsThisMonth}</strong><small>{formatHours(metrics.minutesThisMonth)}</small></article>
            <article><span>Students</span><strong>{metrics.studentCount}</strong><small>Unique names in your log</small></article>
          </div>
          {metrics.months.length > 0 && (
            <div className="tracker-chart-panel">
              <div className="tracker-subheading"><h3>Monthly revenue & costs</h3><span><i className="chart-key-revenue" /> Revenue <i className="chart-key-costs" /> Costs</span></div>
              <div className="tracker-chart" role="img" aria-label="Monthly paid revenue and costs column chart">
                {metrics.months.map((month) => (
                  <div className="chart-month" key={month.key}>
                    <div className="chart-columns">
                      <div className="chart-column-group" title={`Revenue ${formatMoney(month.revenue)}`}>
                        <div className="chart-column chart-revenue" style={{ height: `${Math.max(3, (month.revenue / maxChartValue) * 128)}px` }} />
                      </div>
                      <div className="chart-column-group" title={`Costs ${formatMoney(month.costs)}`}>
                        <div className="chart-column chart-costs" style={{ height: `${Math.max(3, (month.costs / maxChartValue) * 128)}px` }} />
                      </div>
                    </div>
                    <span>{month.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!hasData && (
            <div className="example-prompt">
              <p>Everything starts at zero. Want to see how it works first?</p>
              <button className="button button-green" type="button" disabled={exampleBusy} onClick={() => void loadExamples()}>
                {exampleBusy ? "Loading examples…" : "Load example rows"}
              </button>
            </div>
          )}
          {exampleRowsExist && (
            <div className="example-callout">
              <span>Example data is loaded. Rows marked Example aren&apos;t real. Clear them before you log your own.</span>
              <button type="button" disabled={exampleBusy} onClick={() => void clearExamples()}>
                {exampleBusy ? "Clearing…" : "Clear example rows"}
              </button>
            </div>
          )}
        </section>

        <section className="tracker-section" id="lessons">
          <div className="tracker-section-heading"><span>04</span><div><h2>{editingLessonId ? "Log a lesson (editing)" : "Log a lesson"}</h2><p>Record each lesson and package purchase. Prices and minutes can be adjusted.</p></div></div>
          <form id="lesson-form" className="tracker-form tracker-lesson-form" onSubmit={saveLesson}>
            <Field label="Date" htmlFor="tracker-lesson-date"><input id="tracker-lesson-date" type="date" value={lessonForm.date} onChange={(event) => setLessonForm({ ...lessonForm, date: event.target.value })} required /></Field>
            <Field label="Student" htmlFor="tracker-student"><input id="tracker-student" value={lessonForm.student} onChange={(event) => setLessonForm({ ...lessonForm, student: event.target.value })} placeholder="First and last" required /></Field>
            <Field label="Lesson type" htmlFor="tracker-type"><select id="tracker-type" value={lessonForm.type} onChange={(event) => chooseLessonType(event.target.value)}>{lessonTypes.map((type) => <option value={type.key} key={type.key}>{type.label} · ${type.price}</option>)}</select></Field>
            <Field label="Price ($, editable)" htmlFor="tracker-price"><input id="tracker-price" type="number" step="any" value={lessonForm.price} onChange={(event) => setLessonForm({ ...lessonForm, price: event.target.value })} /></Field>
            <Field label="Minutes" htmlFor="tracker-minutes"><input id="tracker-minutes" type="number" step="any" value={lessonForm.minutes} onChange={(event) => setLessonForm({ ...lessonForm, minutes: event.target.value })} /></Field>
            <Field label="Payment method" htmlFor="tracker-method"><select id="tracker-method" value={lessonForm.method} disabled={lessonForm.type === "packuse"} onChange={(event) => setLessonForm({ ...lessonForm, method: event.target.value })}>{paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></Field>
            <label className="tracker-paid-toggle"><input type="checkbox" checked={lessonForm.paid} disabled={lessonForm.type === "packuse"} onChange={(event) => setLessonForm({ ...lessonForm, paid: event.target.checked })} /><span>Paid</span></label>
            <Field label="Notes" htmlFor="tracker-notes"><input id="tracker-notes" value={lessonForm.notes} onChange={(event) => setLessonForm({ ...lessonForm, notes: event.target.value })} placeholder="What you worked on, what to practice" /></Field>
            <div className="tracker-form-actions">
              <button className="button button-green" type="submit" disabled={busy}>{busy ? "Saving…" : editingLessonId ? "Save changes" : "Add lesson"}</button>
              {editingLessonId && <button className="tracker-cancel-button" type="button" onClick={() => { setEditingLessonId(""); setLessonForm(initialLessonForm()); }}>Cancel</button>}
            </div>
          </form>
          {data.lessons.length > 0 && (
            <>
              <div className="tracker-filter-tabs" role="tablist" aria-label="Filter lesson log">
                <button className={filter === "all" ? "selected" : ""} type="button" onClick={() => setFilter("all")}>All</button>
                <button className={filter === "month" ? "selected" : ""} type="button" onClick={() => setFilter("month")}>This month</button>
                <button className={filter === "unpaid" ? "selected" : ""} type="button" onClick={() => setFilter("unpaid")}>Unpaid <span>{data.lessons.filter((lesson) => !lesson.paid).length}</span></button>
              </div>
              <div className="tracker-table-wrap">
                <table className="tracker-table">
                  <thead><tr><th>Date</th><th>Student</th><th>Type</th><th>Price</th><th>Min</th><th>Paid</th><th>Method</th><th>Notes</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredLessons.map((lesson) => (
                      <tr key={lesson.id}>
                        <td>{displayDate(lesson.date)}</td>
                        <td>{lesson.student}{lesson.id.startsWith("ex-") && <small className="example-row-tag">Example</small>}{lesson.booking_id && <small className="linked-row-tag">Booking</small>}</td>
                        <td>{lessonTypeLabels.get(lesson.type) ?? lessonTypeLabels.get("60")}</td>
                        <td>{formatMoney(lesson.price)}</td>
                        <td>{lesson.minutes === 0 ? "–" : lesson.minutes}</td>
                        <td><span className={`tracker-paid-badge ${lesson.paid ? "paid" : "unpaid"}`}>{lesson.paid ? "Paid" : "Unpaid"}</span></td>
                        <td>{lesson.method}</td>
                        <td className="tracker-note-cell">{lesson.notes || "–"}</td>
                        <td className="tracker-actions"><button type="button" onClick={() => editLesson(lesson)}>Edit</button><button type="button" className="danger-action" onClick={() => void deleteLesson(lesson)}>Delete</button></td>
                      </tr>
                    ))}
                    {filteredLessons.length === 0 && <tr><td className="tracker-empty-cell" colSpan={9}>No lesson entries match this filter.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {data.lessons.length > 0 && (
          <section className="tracker-section" id="students">
            <div className="tracker-section-heading"><span>05</span><div><h2>Students</h2><p>Totals and package credits, built from your lesson log</p></div></div>
            <div className="tracker-table-wrap">
              <table className="tracker-table student-table">
                <thead><tr><th>Student</th><th>Lessons</th><th>Total paid</th><th>Owes</th><th>Pack credits left</th><th>Last seen</th></tr></thead>
                <tbody>{metrics.students.map((student) => (
                  <tr key={student.name.toLocaleLowerCase("en-US")}>
                    <td>{student.name}</td><td>{student.lessons}</td><td>{formatMoney(student.totalPaid)}</td>
                    <td className={student.owes > 0 ? "tracker-danger-value" : ""}>{formatMoney(student.owes)}</td>
                    <td className={student.credits < 0 ? "tracker-danger-value" : ""}>{!student.boughtPack && student.credits === 0 ? "–" : student.credits}</td>
                    <td>{displayDate(student.lastSeen)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p className="tracker-footnote">Built from your lesson log. Credits go up when you log a pack purchase and down by one for each Package lesson.</p>
          </section>
        )}

        <section className="tracker-section" id="costs">
          <div className="tracker-section-heading"><span>06</span><div><h2>{editingCostId ? "Costs (editing)" : "Costs"}</h2><p>Track business expenses on the day they happen.</p></div></div>
          <form id="cost-form" className="tracker-form tracker-cost-form" onSubmit={saveCost}>
            <Field label="Date" htmlFor="tracker-cost-date"><input id="tracker-cost-date" type="date" value={costForm.date} onChange={(event) => setCostForm({ ...costForm, date: event.target.value })} required /></Field>
            <Field label="Category" htmlFor="tracker-cost-category"><select id="tracker-cost-category" value={costForm.category} onChange={(event) => setCostForm({ ...costForm, category: event.target.value })}>{costCategories.map((category) => <option key={category}>{category}</option>)}</select></Field>
            <Field label="Amount ($)" htmlFor="tracker-cost-amount"><input id="tracker-cost-amount" type="number" step="any" value={costForm.amount} onChange={(event) => setCostForm({ ...costForm, amount: event.target.value })} placeholder="12 or 12.50" required /></Field>
            <Field label="Note" htmlFor="tracker-cost-note"><input id="tracker-cost-note" value={costForm.note} onChange={(event) => setCostForm({ ...costForm, note: event.target.value })} placeholder="What it was for" /></Field>
            <div className="tracker-form-actions">
              <button className="button button-green" type="submit" disabled={busy}>{busy ? "Saving…" : editingCostId ? "Save changes" : "Add cost"}</button>
              {editingCostId && <button className="tracker-cancel-button" type="button" onClick={() => { setEditingCostId(""); setCostForm(initialCostForm()); }}>Cancel</button>}
            </div>
          </form>
          {data.costs.length > 0 && (
            <div className="tracker-cost-layout">
              <div className="tracker-table-wrap">
                <table className="tracker-table">
                  <thead><tr><th>Date</th><th>Category</th><th>Amount</th><th>Note</th><th>Actions</th></tr></thead>
                  <tbody>{data.costs.map((cost) => (
                    <tr key={cost.id}><td>{displayDate(cost.date)}</td><td>{cost.category}</td><td>{formatMoney(cost.amount)}</td><td>{cost.note || "–"}{cost.id.startsWith("ex-") && <small className="example-row-tag">Example</small>}</td><td className="tracker-actions"><button type="button" onClick={() => editCost(cost)}>Edit</button><button type="button" className="danger-action" onClick={() => void deleteCost(cost)}>Delete</button></td></tr>
                  ))}</tbody>
                </table>
              </div>
              {metrics.totalsByCategory.length > 0 && <div className="tracker-category-totals"><h3>Costs by category</h3>{metrics.totalsByCategory.map((item) => <div key={item.category}><span>{item.category}</span><strong>{formatMoney(item.total)}</strong></div>)}</div>}
            </div>
          )}
        </section>

        <section className="tracker-section" id="backup">
          <div className="tracker-section-heading"><span>07</span><div><h2>Back up your data</h2><p>Keep a copy of your lesson and cost log somewhere safe.</p></div></div>
          <div className="tracker-save-callout"><span className="save-status-dot" />Your data is saved on the server.</div>
          <div className="tracker-backup-grid">
            <div className="tracker-backup-card">
              <h3>Full backup</h3><p>Copy this JSON block to save a complete backup of your tracker.</p>
              <textarea className="tracker-json-area" aria-label="Full backup JSON" readOnly value={backupText} />
              <button className="tracker-secondary-button" type="button" onClick={() => void copyBackup()}>Copy full backup</button>
            </div>
            <div className="tracker-backup-card">
              <h3>Restore</h3><p>Restoring replaces all current lesson and cost entries.</p>
              <textarea className="tracker-json-area restore-area" aria-label="Paste a Full backup here to restore" placeholder="Paste a Full backup here to restore" value={restoreText} onChange={(event) => setRestoreText(event.target.value)} />
              <button className="button button-green" type="button" disabled={!restoreText.trim() || busy} onClick={() => void restoreBackup()}>Restore from backup</button>
            </div>
          </div>
          {hasData && (
            <div className="tracker-clear-row">
              {!confirmClear ? <button className="tracker-danger-button" type="button" onClick={() => setConfirmClear(true)}>Clear everything</button> : (
                <div className="tracker-clear-confirm"><strong>Delete every lesson and cost?</strong><button className="tracker-danger-button" type="button" disabled={busy} onClick={() => void clearAll()}>Yes, clear all</button><button className="tracker-cancel-button" type="button" onClick={() => setConfirmClear(false)}>Keep my data</button></div>
              )}
            </div>
          )}
          <div className="tracker-csv-list">
            {data.lessons.length > 0 && <details><summary>Lessons as CSV (for Google Sheets)</summary><div><p>Download your lesson log with dates in ascending order.</p><a className="tracker-secondary-button" href="/api/admin/tracker/lessons.csv">Download lessons CSV</a></div></details>}
            {data.costs.length > 0 && <details><summary>Costs as CSV (for Google Sheets)</summary><div><p>Download your cost log with dates in ascending order.</p><a className="tracker-secondary-button" href="/api/admin/tracker/costs.csv">Download costs CSV</a></div></details>}
          </div>
        </section>
        <p className="tracker-private-note">Private owner dashboard · Data is stored in this site&apos;s SQLite database.</p>
      </div>
    </main>
  );
}
