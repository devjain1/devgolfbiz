"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Lesson = {
  id: string;
  name: string;
  description: string;
  duration: string;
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
    id: "private",
    name: "One-on-one coaching",
    description: "A focused session built around your swing and your goals.",
    duration: "60 min",
    price: 120,
    tag: "MOST POPULAR",
  },
  {
    id: "course",
    name: "On-course strategy",
    description: "Take your practice to the course and make smarter decisions.",
    duration: "90 min",
    price: 180,
  },
  {
    id: "junior",
    name: "Junior & beginner",
    description: "A relaxed, confidence-building introduction to the game.",
    duration: "45 min",
    price: 75,
  },
];

const coaches: Coach[] = [
  {
    id: "maya",
    name: "Maya Chen",
    specialty: "Full swing & course confidence",
    initials: "MC",
    tone: "sage",
  },
  {
    id: "leon",
    name: "Leon Brooks",
    specialty: "Short game & scoring",
    initials: "LB",
    tone: "sand",
  },
  {
    id: "olivia",
    name: "Olivia Grant",
    specialty: "Juniors & new golfers",
    initials: "OG",
    tone: "blue",
  },
];

const timeSlots = ["8:30 AM", "10:00 AM", "11:30 AM", "1:30 PM", "3:00 PM"];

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
  const [selectedLesson, setSelectedLesson] = useState(lessons[0].id);
  const [selectedCoach, setSelectedCoach] = useState(coaches[0].id);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [minimumDate, setMinimumDate] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10);
    setMinimumDate(localDate);
  }, []);

  const lesson = lessons.find((item) => item.id === selectedLesson) ?? lessons[0];
  const coach = coaches.find((item) => item.id === selectedCoach) ?? coaches[0];

  function chooseLesson(id: string) {
    setSelectedLesson(id);
    setNotice("");
    scrollToBooking();
  }

  function chooseCoach(id: string) {
    setSelectedCoach(id);
    setNotice("");
    scrollToBooking();
  }

  function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDate || !selectedTime) {
      setNotice("Choose a date and a time to see your demo booking summary.");
      return;
    }
    setNotice(
      `Demo booking prepared: ${lesson.name} with ${coach.name} on ${new Date(
        `${selectedDate}T12:00:00`,
      ).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })} at ${selectedTime}. No reservation has been made.`,
    );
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
              <span>MC</span><span>LB</span><span>OG</span>
            </div>
            <p><strong>Good hands, great humans.</strong><br />Coaching ideas for wherever you are in the game.</p>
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

      <section className="trust-bar" aria-label="Sample lesson details">
        <div><strong>3</strong><span>lesson formats</span></div>
        <span className="trust-divider" />
        <div><strong>3</strong><span>example coach profiles</span></div>
        <span className="trust-divider" />
        <div><strong>From $75</strong><span>sample lesson pricing</span></div>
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
          {lessons.map((item, index) => (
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
                <span>{item.duration}<small> · from ${item.price}</small></span>
                <button className="round-arrow" onClick={() => chooseLesson(item.id)} aria-label={`Choose ${item.name}`}>↗</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="coach-section" id="coaches">
        <div className="coach-copy">
          <p className="eyebrow">EXAMPLE COACH ROSTER</p>
          <h2>Good coaches.<br /><em>Better golf days.</em></h2>
          <p>Real golfers, great listeners, and very good at helping you make the next shot feel simpler.</p>
          <a href="#booking" className="text-link" onClick={() => setNotice("")}>Find your coach <span aria-hidden="true">↓</span></a>
        </div>
        <div className="coach-grid">
          {coaches.map((item) => (
            <article className="coach-card" key={item.id}>
              <div className={`coach-portrait portrait-${item.tone}`} aria-hidden="true">
                <span className="portrait-sun" />
                <span className="portrait-initials">{item.initials}</span>
                <span className="portrait-caption">YOUR FUTURE GOLF BUDDY</span>
              </div>
              <div className="coach-card-info">
                <div><h3>{item.name}</h3><span>Sample coach profile</span></div>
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
          <p className="booking-lead">Pick a lesson, choose a time that works, and we&apos;ll get you set up.</p>
          <div className="booking-summary">
            <span className="summary-label">YOUR LESSON</span>
            <strong>{lesson.name}</strong>
            <span>{lesson.duration} · ${lesson.price} · with {coach.name}</span>
            <a href="#lessons">Change lesson <span aria-hidden="true">↗</span></a>
          </div>
          <p className="demo-disclaimer"><span aria-hidden="true">ⓘ</span> Demo experience: coach profiles, prices, and time slots are examples. No real lesson is reserved.</p>
        </div>
        <form className="booking-form" onSubmit={handleBooking}>
          <div className="form-heading">
            <span className="form-step">01 <i /> 02 <i /> 03</span>
            <h3>Pick your time</h3>
          </div>
          <label className="field-label" htmlFor="lesson-date">Choose a date</label>
          <input
            className="date-input"
            id="lesson-date"
            type="date"
            min={minimumDate}
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value);
              setNotice("");
            }}
            required
          />
          <fieldset className="time-fieldset">
            <legend className="field-label">Available times <span>Local time</span></legend>
            <div className="time-grid">
              {timeSlots.map((time) => (
                <button
                  type="button"
                  className={`time-slot${selectedTime === time ? " selected" : ""}`}
                  key={time}
                  aria-pressed={selectedTime === time}
                  onClick={() => {
                    setSelectedTime(time);
                    setNotice("");
                  }}
                >
                  {time}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="selected-coach">
            <span className={`coach-mini portrait-${coach.tone}`} aria-hidden="true">{coach.initials}</span>
            <span><small>YOUR COACH</small><strong>{coach.name}</strong></span>
            <a href="#coaches">Change</a>
          </div>
          <button className="button button-green booking-submit" type="submit">
            See booking summary <span aria-hidden="true">↗</span>
          </button>
          <p className="form-footnote">No payment or reservation is made in this demo.</p>
          {notice && <p className="booking-notice" role="status">{notice}</p>}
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
