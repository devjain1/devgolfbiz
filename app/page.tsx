"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Lesson = {
  id: string;
  name: string;
  description: string;
  minutes: number;
  price: number;
  tag?: string;
};

type Coach = {
  id: string;
  name: string;
  specialty: string;
  initials: string;
  tone: string;
};

const lessons: Lesson[] = [
  {
    id: "30",
    name: "30-min lesson",
    description: "A focused half-hour to work on one part of your game.",
    minutes: 30,
    price: 30,
  },
  {
    id: "60",
    name: "1-hr lesson",
    description: "A full hour to build a repeatable swing and clear practice plan.",
    minutes: 60,
    price: 50,
    tag: "MOST POPULAR",
  },
  {
    id: "90",
    name: "90-min lesson",
    description: "Extra time for a deeper practice session and on-course skills.",
    minutes: 90,
    price: 70,
  },
  {
    id: "buddy",
    name: "Buddy lesson",
    description: "Bring a playing partner and learn together. Price is per person.",
    minutes: 60,
    price: 35,
  },
  {
    id: "clinic",
    name: "Clinic, 3–4 players",
    description: "Small-group instruction with room for individual feedback.",
    minutes: 60,
    price: 25,
  },
  {
    id: "nine",
    name: "9-hole playing lesson",
    description: "On-course coaching for decisions, strategy, and scoring.",
    minutes: 150,
    price: 110,
  },
];

const coaches: Coach[] = [
  {
    id: "dev",
    name: "Dev Jain",
    specialty: "Golf lessons in San Juan Capistrano",
    initials: "DJ",
    tone: "sage",
  },
];

type AvailableSlot = { time: string; available: boolean };
type BookingConfirmation = {
  id: string;
  date: string;
  start_time: string;
  lesson_label: string;
  price: number;
  status: string;
};

function pacificDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function displayTime(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

function scrollToBooking() {
  document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
}

function CourseIllustration() {
  return (
    <svg
      className="course-illustration"
      viewBox="0 0 720 510"
      role="img"
      aria-label="Illustration of a sunny golf course with a flag on the green"
    >
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#233a31" />
          <stop offset="1" stopColor="#5a644b" />
        </linearGradient>
        <linearGradient id="fairway" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#829765" />
          <stop offset="1" stopColor="#3c5940" />
        </linearGradient>
      </defs>
      <rect width="720" height="510" rx="26" fill="url(#sky)" />
      <circle cx="564" cy="104" r="43" fill="#e2bb70" />
      <path
        d="M0 265c95-58 184-46 262-4 78 43 167 26 250-15 76-38 140-43 208-4v268H0z"
        fill="#526b4c"
      />
      <path
        d="M0 325c107-43 186-37 279 1 98 39 186 20 279-22 60-27 111-30 162-15v221H0z"
        fill="#354c39"
      />
      <path
        d="M147 510c28-89 105-149 197-179 97-32 157-12 219-54 44-30 91-27 157-13v246z"
        fill="url(#fairway)"
      />
      <path
        d="M208 510c36-76 92-112 177-142 72-26 135-19 207-55 40-20 79-19 128-7v204z"
        fill="#aeb97d"
      />
      <path
        d="M247 510c45-58 96-85 163-105 83-25 151-19 232-55 28-13 51-16 78-14v174z"
        fill="#58734d"
      />
      <ellipse cx="506" cy="361" rx="85" ry="25" fill="#aeb97d" />
      <ellipse cx="506" cy="361" rx="52" ry="14" fill="#718b56" />
      <path d="M509 353V176" stroke="#e7edda" strokeWidth="5" />
      <path d="M512 179h91l-29 31h-62z" fill="#df805f" />
      <circle cx="295" cy="432" r="7" fill="#e7edda" />
      <path d="M296 432c47-12 112-27 186-61" fill="none" stroke="#e7edda" strokeDasharray="5 8" strokeWidth="2" opacity=".8" />
      <path d="M46 303c35-30 55-32 86-27M618 293c22-21 42-25 66-20" fill="none" stroke="#91a27d" strokeLinecap="round" strokeWidth="4" opacity=".8" />
      <g fill="#263e30">
        <path d="M80 267c-15-16-13-36 1-49 14 13 16 33 1 49z" />
        <path d="M82 287v-22" stroke="#34583e" strokeWidth="4" />
        <path d="M654 262c-15-16-13-36 1-49 14 13 16 33 1 49z" />
        <path d="M656 282v-22" stroke="#34583e" strokeWidth="4" />
      </g>
      <rect x="25" y="25" width="172" height="40" rx="20" fill="#17241b" opacity=".92" />
      <circle cx="47" cy="45" r="5" fill="#b7ce91" />
      <text x="61" y="50" fill="#e2ead7" fontFamily="Arial, sans-serif" fontSize="13" fontWeight="700" letterSpacing="1.5">THE PRACTICE GREEN</text>
    </svg>
  );
}

export default function Home() {
  const [lessonOptions, setLessonOptions] = useState(lessons);
  const [selectedLesson, setSelectedLesson] = useState("60");
  const [selectedCoach, setSelectedCoach] = useState(coaches[0].id);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [minimumDate, setMinimumDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [studentName, setStudentName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [booking, setBooking] = useState<BookingConfirmation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const today = pacificDate();
    setMinimumDate(today);
    setSelectedDate(today);
    fetch("/api/booking/lesson-types")
      .then(async (response) => {
        if (!response.ok) throw new Error("Lesson prices could not be loaded.");
        const data = await response.json();
        if (Array.isArray(data.lessonTypes) && data.lessonTypes.length) {
          setLessonOptions(
            data.lessonTypes.map((item: { key: string; label: string; price: number; minutes: number }) => ({
              id: item.key,
              name: item.label,
              description: lessons.find((lesson) => lesson.id === item.key)?.description ?? item.label,
              minutes: item.minutes,
              price: item.price,
            })),
          );
        }
      })
      .catch(() => setNotice("Lesson prices are temporarily unavailable. Please try again later."));
  }, []);

  useEffect(() => {
    if (!selectedDate || !selectedLesson) return;
    const controller = new AbortController();
    setAvailableSlots([]);
    setAvailabilityError("");
    setAvailabilityLoading(true);
    setSelectedTime("");
    fetch(
      `/api/booking/availability?date=${encodeURIComponent(selectedDate)}&lessonType=${encodeURIComponent(selectedLesson)}`,
      { signal: controller.signal },
    )
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Times could not be loaded.");
        setAvailableSlots(data.slots);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAvailabilityError(error instanceof Error ? error.message : "Times could not be loaded.");
      })
      .finally(() => setAvailabilityLoading(false));
    return () => controller.abort();
  }, [selectedDate, selectedLesson]);

  const lesson = lessonOptions.find((item) => item.id === selectedLesson) ?? lessonOptions[0];
  const coach = coaches.find((item) => item.id === selectedCoach) ?? coaches[0];

  function chooseLesson(id: string) {
    setSelectedLesson(id);
    setBooking(null);
    setNotice("");
    scrollToBooking();
  }

  function chooseCoach(id: string) {
    setSelectedCoach(id);
    setNotice("");
    scrollToBooking();
  }

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDate || !selectedTime || !lesson) {
      setNotice("Choose a date and an available time.");
      return;
    }
    setNotice("");
    setBooking(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, startTime: selectedTime, lessonType: lesson.id, studentName, email, phone, notes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The booking could not be saved.");
      setBooking(data.booking);
      setSelectedTime("");
      setNotice("");
      const [hour, minute] = selectedTime.split(":").map(Number);
      const bookedStart = hour * 60 + minute;
      setAvailableSlots((slots) =>
        slots.map((slot) => {
          const [slotHour, slotMinute] = slot.time.split(":").map(Number);
          const slotStart = slotHour * 60 + slotMinute;
          const overlapsBookedTime =
            slotStart < bookedStart + lesson.minutes && bookedStart < slotStart + lesson.minutes;
          return { ...slot, available: slot.available && !overlapsBookedTime };
        }),
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The booking could not be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#" aria-label="Fairway home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 30 30">
              <path d="M8 25V5" />
              <path d="M9 6c5-3 9 2 14-1v10c-5 3-9-2-14 1" />
              <path d="M4 25h10" />
            </svg>
          </span>
          <span>fairway<span className="brand-period">.</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#lessons">Lessons</a>
          <a href="#coaches">Our coaches</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <button className="button button-dark header-cta" onClick={scrollToBooking}>
          Book a lesson <span aria-hidden="true">↗</span>
        </button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> GOOD GOLF, GOOD COMPANY</p>
          <h1>Find your feel.<br /><em>Find your game.</em></h1>
          <p className="hero-description">
            One great lesson can change the way you play. Meet your coach, work on
            what matters, and head to the first tee feeling ready.
          </p>
          <div className="hero-actions">
            <button className="button button-green" onClick={scrollToBooking}>
              Find your lesson <span aria-hidden="true">↗</span>
            </button>
            <a className="text-link" href="#lessons">Explore lesson types <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-proof">
            <div className="proof-avatars" aria-hidden="true">
              <span>DJ</span>
            </div>
            <p><strong>Coaching with Dev Jain.</strong><br />Personal lessons in San Juan Capistrano.</p>
          </div>
        </div>
        <div className="hero-art">
          <CourseIllustration />
          <div className="hero-note">
            <span className="note-icon" aria-hidden="true">✳</span>
            <span><strong>Made for your game</strong><small>Not a one-size-fits-all swing.</small></span>
          </div>
          <div className="hero-stamp"><span>PLAY</span><span>YOUR</span><span>WAY</span><b>↗</b></div>
        </div>
        <span className="hero-scribble" aria-hidden="true">↘</span>
      </section>

      <section className="trust-bar" aria-label="Lesson details">
        <div><strong>6</strong><span>lesson formats</span></div>
        <span className="trust-divider" />
        <div><strong>Dev Jain</strong><span>your golf instructor</span></div>
        <span className="trust-divider" />
        <div><strong>From $25</strong><span>per player</span></div>
        <span className="trust-divider" />
        <div><strong>Your pace</strong><span>beginner to improving</span></div>
      </section>

      <section className="section lessons-section" id="lessons">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A LITTLE HELP GOES A LONG WAY</p>
            <h2>There&apos;s a lesson<br /><em>for your next step.</em></h2>
          </div>
          <p className="section-intro">
            New to the game or chasing a lower handicap? Start with what you want
            to get better at. We&apos;ll take it from there.
          </p>
        </div>
        <div className="lesson-grid">
          {lessonOptions.map((item, index) => (
            <article className={`lesson-card lesson-card-${index + 1}`} key={item.id}>
              <div className="lesson-card-top">
                <span className="lesson-number">0{index + 1}</span>
                {item.tag && <span className="lesson-tag">{item.tag}</span>}
              </div>
              <div className="lesson-symbol" aria-hidden="true">
                {index === 0 ? "↗" : index === 1 ? "◎" : "✳"}
              </div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <div className="lesson-card-bottom">
                <span>{item.minutes ? `${item.minutes} min` : "By appointment"}<small> · $${item.price}</small></span>
                <button className="round-arrow" onClick={() => chooseLesson(item.id)} aria-label={`Choose ${item.name}`}>↗</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="coach-section" id="coaches">
        <div className="coach-copy">
          <p className="eyebrow">YOUR INSTRUCTOR</p>
          <h2>Good coaching.<br /><em>Better golf days.</em></h2>
          <p>Dev Jain offers practical golf instruction in San Juan Capistrano, with lessons shaped around your goals and experience.</p>
          <a href="#booking" className="text-link" onClick={() => setNotice("")}>Find your coach <span aria-hidden="true">↓</span></a>
        </div>
        <div className="coach-grid">
          {coaches.map((item) => (
            <article className="coach-card" key={item.id}>
              <div className={`coach-portrait portrait-${item.tone}`} aria-hidden="true">
                <span className="portrait-sun" />
                <span className="portrait-initials">{item.initials}</span>
                <span className="portrait-caption">GOLF INSTRUCTOR</span>
              </div>
              <div className="coach-card-info">
                <div><h3>{item.name}</h3><span>San Juan Capistrano, CA</span></div>
                <p>{item.specialty}</p>
                <button className="coach-select" onClick={() => chooseCoach(item.id)}>
                  Book with {item.name.split(" ")[0]} <span aria-hidden="true">↗</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="booking-section" id="booking">
        <div className="booking-aside">
          <p className="eyebrow"><span className="eyebrow-dot" /> YOUR NEXT GOOD GOLF DAY</p>
          <h2>Let&apos;s get<br /><em>you out there.</em></h2>
          <p className="booking-lead">Choose a lesson and an open time. Requests are held pending confirmation.</p>
          <div className="booking-summary">
            <span className="summary-label">YOUR LESSON</span>
            <strong>{lesson.name}</strong>
            <span>{lesson.minutes} min · ${lesson.price} · with {coach.name}</span>
            <a href="#lessons">Change lesson <span aria-hidden="true">↗</span></a>
          </div>
          <p className="demo-disclaimer"><span aria-hidden="true">ⓘ</span> A time is reserved for your request after this form is submitted. The instructor will confirm it with you.</p>
        </div>
        <form className="booking-form" onSubmit={handleBooking}>
          <div className="form-heading">
            <span className="form-step">BOOK A LESSON</span>
            <h3>Your details</h3>
          </div>
          <label className="field-label" htmlFor="lesson-date">Lesson date</label>
          <input
            className="date-input"
            id="lesson-date"
            type="date"
            min={minimumDate}
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value);
              setBooking(null);
              setNotice("");
            }}
            required
          />
          <fieldset className="time-fieldset">
            <legend className="field-label">Available times <span>Pacific Time</span></legend>
            <div className="time-grid">
              {availableSlots.map(({ time, available }) => (
                <button
                  type="button"
                  className={`time-slot${selectedTime === time ? " selected" : ""}`}
                  key={time}
                  disabled={!available}
                  aria-pressed={selectedTime === time}
                  onClick={() => {
                    setSelectedTime(time);
                    setBooking(null);
                    setNotice("");
                  }}
                >
                  {displayTime(time)}
                </button>
              ))}
            </div>
            {availabilityLoading && <p className="form-footnote">Checking open times…</p>}
            {!availabilityLoading && !availabilityError && availableSlots.length === 0 && (
              <p className="form-footnote">No open times for this lesson and date. Choose another date.</p>
            )}
            {availabilityError && <p className="booking-notice" role="alert">{availabilityError}</p>}
          </fieldset>
          <div className="booking-contact-fields">
            <label className="field-label" htmlFor="student-name">Your name</label>
            <input id="student-name" className="date-input" value={studentName} onChange={(event) => setStudentName(event.target.value)} autoComplete="name" required maxLength={120} />
            <label className="field-label" htmlFor="student-email">Email</label>
            <input id="student-email" className="date-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} />
            <label className="field-label" htmlFor="student-phone">Phone (optional)</label>
            <input id="student-phone" className="date-input" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" maxLength={40} />
            <label className="field-label" htmlFor="booking-notes">Anything to share? (optional)</label>
            <textarea id="booking-notes" className="date-input booking-notes-input" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} />
          </div>
          <div className="selected-coach">
            <span className={`coach-mini portrait-${coach.tone}`} aria-hidden="true">{coach.initials}</span>
            <span><small>YOUR COACH</small><strong>{coach.name}</strong></span>
          </div>
          <button className="button button-green booking-submit" type="submit" disabled={submitting || !selectedTime}>
            {submitting ? "Sending request…" : "Request this lesson"} <span aria-hidden="true">↗</span>
          </button>
          <p className="form-footnote">No payment is collected. No email will be sent yet.</p>
          {notice && <p className="booking-notice" role="status">{notice}</p>}
          {booking && (
            <div className="booking-notice" role="status">
              <strong>Booking request received.</strong>
              <p>{booking.lesson_label} with {coach.name} on {new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} at {displayTime(booking.start_time)} Pacific Time. The request is pending instructor confirmation.</p>
              <a className="button button-green calendar-download" href={`/api/booking/${booking.id}/calendar`}>Download calendar invite (.ics)</a>
            </div>
          )}
        </form>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-heading">
          <p className="eyebrow">EASY AS A TAP-IN</p>
          <h2>Three steps to a<br /><em>better day on the course.</em></h2>
        </div>
        <div className="how-steps">
          <article><span>01</span><h3>Find your fit</h3><p>Choose the lesson and coach that feel right for your game.</p></article>
          <article><span>02</span><h3>Pick a time</h3><p>Find a spot on the calendar that works with your week.</p></article>
          <article><span>03</span><h3>Play with purpose</h3><p>Show up, have fun, and leave with something new to try.</p></article>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#">
          <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 30 30"><path d="M8 25V5" /><path d="M9 6c5-3 9 2 14-1v10c-5 3-9-2-14 1" /><path d="M4 25h10" /></svg></span>
          <span>fairway<span className="brand-period">.</span></span>
        </a>
        <p>More good golf days, together.</p>
        <span>© 2026 Fairway Golf Co.</span>
      </footer>
    </main>
  );
}
