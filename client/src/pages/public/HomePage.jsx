import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Activity,
  ShieldCheck,
  ChevronDown,
  BedDouble,
  Stethoscope,
  Ambulance,
  HeartHandshake,
  TrendingUp,
  Star,
  Award,
} from 'lucide-react';
import { DottedCross } from '../../components/BrandLogo';
import Reveal from '../../components/Reveal';
import { apiRequest } from '../../api/client';

const TYPEWRITER_PHRASES = [
  'Ambulance Service',
  'Emergency Care',
  'Trauma & Triage',
  'Critical Support',
];

const HERO_FEATURES = [
  { icon: Ambulance, label: '24/7 Ambulance Ready' },
  { icon: Stethoscope, label: 'Board-Certified Doctors' },
  { icon: Activity, label: 'On-Site Diagnostics' },
  { icon: BedDouble, label: 'Live Bed Allocation' },
  { icon: ShieldCheck, label: 'No Appointment Needed' },
];

const MONTHLY_CASES = [
  { month: 'Jul', cases: 920, rate: 98.4 },
  { month: 'Aug', cases: 1040, rate: 98.7 },
  { month: 'Sep', cases: 1120, rate: 98.9 },
  { month: 'Oct', cases: 1190, rate: 99.0 },
  { month: 'Nov', cases: 1280, rate: 99.1 },
  { month: 'Dec', cases: 1390, rate: 99.3 },
];

const SPEED_BENCHMARKS = [
  { label: 'Initial Triage Assessment', ours: 6.8, national: 28, unit: 'min' },
  { label: 'Nurse Vital Signs Recorded', ours: 4.2, national: 19, unit: 'min' },
  { label: 'Physician First Consult', ours: 11.5, national: 42, unit: 'min' },
];

const CARE_BREAKDOWN = [
  { label: 'Emergency & Trauma', pct: 45, color: '#09227d' },
  { label: 'Cardiac & Chest Pain', pct: 28, color: '#dc0100' },
  { label: 'Acute Diagnostics & Care', pct: 27, color: '#3b82f6' },
];

const TESTIMONIALS = [
  {
    name: 'Maha El-Shenawy',
    tag: 'Treated in under 10 minutes',
    quote:
      'My father arrived with sudden chest pain at 2 AM. Triage and cardiac consult happened within minutes — zero paperwork delay.',
  },
  {
    name: 'Tarek Mansour',
    tag: 'Seamless ICU Transfer',
    quote:
      'The ER nurses tracked his vitals every 30 minutes and coordinated his Cardiac ICU bed transfer smoothly while keeping our family informed.',
  },
  {
    name: 'Nourhan Adel',
    tag: '24/7 Walk-In Care',
    quote:
      'No appointment needed, spotless trauma bay, clear prescription instructions, and compassionate physicians from arrival to discharge.',
  },
];

const SAFETY_ITEMS = [
  {
    title: 'Licensed emergency medical facility',
    body: 'Board-certified emergency physicians, trauma surgeons, and triage nurses on duty 24/7 with immediate trauma bay readiness.',
  },
  {
    title: 'Immediate care — no identity or payment required upfront',
    body: 'Unidentified patients arriving by ambulance are admitted and triaged immediately without waiting for billing or identity verification.',
  },
  {
    title: 'On-site diagnostics & continuous vitals monitoring',
    body: 'Dedicated nursing staff record time-stamped blood pressure, heart rate, temperature, and SpO2 separately from severity triage.',
  },
  {
    title: 'Strict bed allocation & safety protocols',
    body: 'Real-time room and bed tracking prevents overlapping bed assignments and coordinates smooth inpatient ICU transfers.',
  },
];

const TICKER_ITEMS = [
  'Walk-ins welcome',
  'On-site diagnostics & triage',
  'Board-certified physicians',
  '24/7 Emergency care',
  'No appointment required',
  'Immediate trauma bay readiness',
];

function useTypewriter(phrases, typeSpeed = 85, deleteSpeed = 48, pauseMs = 1500) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = phrases[phraseIdx];
    let timer;

    if (!deleting && charCount < current.length) {
      timer = setTimeout(() => setCharCount((c) => c + 1), typeSpeed);
    } else if (!deleting && charCount === current.length) {
      timer = setTimeout(() => setDeleting(true), pauseMs);
    } else if (deleting && charCount > 0) {
      timer = setTimeout(() => setCharCount((c) => c - 1), deleteSpeed);
    } else if (deleting && charCount === 0) {
      setDeleting(false);
      setPhraseIdx((i) => (i + 1) % phrases.length);
    }

    return () => clearTimeout(timer);
  }, [phrases, phraseIdx, charCount, deleting, typeSpeed, deleteSpeed, pauseMs]);

  return phrases[phraseIdx].slice(0, charCount);
}

export default function HomePage() {
  const [summary, setSummary] = useState(null);
  const [openIdx, setOpenIdx] = useState(0);
  const [hoveredMonth, setHoveredMonth] = useState(5);
  const typedText = useTypewriter(TYPEWRITER_PHRASES);

  useEffect(() => {
    apiRequest('/public/summary')
      .then(setSummary)
      .catch(() => setSummary(null));
  }, []);

  const maxCases = 1500;
  const donutCircumference = 2 * Math.PI * 56;
  let cumulativePct = 0;

  return (
    <div>
      {/* 1. Full-Bleed Deep-Navy Hero with Transparent Navbar & Typewriter Effect */}
      <section
        style={{
          position: 'relative',
          minHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09227d',
          overflow: 'hidden',
          paddingTop: 112,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'url(/images/er-hero.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.48,
            filter: 'grayscale(20%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(16, 33, 108, 0.68) 0%, rgba(9, 34, 125, 0.58) 55%, rgba(12, 27, 88, 0.78) 100%)',
          }}
        />

        <div
          className="container"
          style={{
            position: 'relative',
            zIndex: 2,
            textAlign: 'center',
            margin: 'auto',
            paddingTop: 32,
            paddingBottom: 48,
            maxWidth: 960,
          }}
        >
          <h1
            className="hero-float-1"
            style={{
              color: '#ffffff',
              fontSize: 'clamp(38px, 5.6vw, 72px)',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              marginBottom: 22,
            }}
          >
            <span style={{ display: 'block' }}>24/7 Trusted</span>
            <span style={{ display: 'block', color: '#ff1f1f', minHeight: '1.15em' }}>
              {typedText}
              <span className="typewriter-cursor" aria-hidden="true" />
            </span>
            <span style={{ display: 'block' }}>with Urgent Care</span>
          </h1>

          <p
            className="hero-float-2"
            style={{
              color: '#e2e8f0',
              fontSize: 'clamp(16px, 1.5vw, 20px)',
              fontWeight: 500,
              maxWidth: 640,
              margin: '0 auto 34px',
            }}
          >
            Urgent Care &amp; Emergency Medical Clinic — Walk in anytime, no appointment required.
          </p>

          <div
            className="hero-float-3"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <Link to="/contact" className="btn btn-accent" style={{ padding: '15px 32px', fontSize: 16 }}>
              Open Support Ticket <ArrowRight size={18} />
            </Link>
            <Link to="/doctors" className="btn btn-outline-light" style={{ padding: '15px 32px', fontSize: 16 }}>
              Meet Our Doctors
            </Link>
          </div>
        </div>

        <div
          className="hero-float-4"
          style={{
            position: 'relative',
            zIndex: 2,
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            background: 'rgba(6, 20, 74, 0.35)',
            backdropFilter: 'blur(6px)',
            padding: '22px 0',
          }}
        >
          <div
            className="container"
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 20,
            }}
          >
            {HERO_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    color: '#e2e8f0',
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 600,
                    fontSize: 15,
                  }}
                >
                  <Icon size={20} color="#93c5fd" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Scrolling Red Marquee Ticker Strip */}
      <div className="marquee-strip">
        <div className="marquee-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="marquee-item">
              <DottedCross size={18} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 3. Marketing Impact KPIs + Live Hospital Readiness */}
      <section style={{ padding: '72px 0 40px', background: 'var(--color-alternate)' }}>
        <div className="container">
          <Reveal>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
              <span className="badge badge-navy" style={{ marginBottom: 10 }}>
                <span className="live-dot" /> Proven Clinical Excellence
              </span>
              <h2 style={{ fontSize: 'clamp(28px, 3.2vw, 42px)', marginBottom: 10 }}>
                Numbers That Save Lives Every Day
              </h2>
              <p style={{ maxWidth: 620, margin: '0 auto', color: '#364159', fontSize: 16.5 }}>
                Faster triage, board-certified specialists, and real-time bed readiness — backed by
                transparent clinical performance metrics.
              </p>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                gap: 20,
              }}
            >
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: '#ffe5e5', color: '#dc0100', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <HeartHandshake size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    98.6%
                  </div>
                  <div style={{ fontSize: 13.5, color: '#6c757d' }}>Patient Satisfaction</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: '#e9eeff', color: '#09227d', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Clock size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    &lt; 7 min
                  </div>
                  <div style={{ fontSize: 13.5, color: '#6c757d' }}>Avg. ER Triage Wait</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: '#e6f7ee', color: '#0f7a43', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Award size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    12,400+
                  </div>
                  <div style={{ fontSize: 13.5, color: '#6c757d' }}>Patients Treated Yearly</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: '#fff4db', color: '#a15c00', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BedDouble size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    {summary ? `${summary.available_beds} / ${summary.total_beds}` : '4 / 6'}
                  </div>
                  <div style={{ fontSize: 13.5, color: '#6c757d' }}>
                    Live ER Beds Ready ({summary ? summary.doctors : 3} Doctors)
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. Interactive Clinical Performance Dashboard & Graphs */}
      <section style={{ padding: '32px 0 76px', background: 'var(--color-alternate)' }}>
        <div className="container">
          <Reveal delay={100}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
                gap: 22,
              }}
            >
              {/* Chart 1: Monthly Emergency Cases Bar Chart */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 10, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#dc0100', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Growth &amp; Outcomes
                    </div>
                    <h3 style={{ fontSize: 19, marginTop: 2 }}>Monthly Emergency Cases</h3>
                  </div>
                  <span className="badge badge-green">
                    <TrendingUp size={13} /> {MONTHLY_CASES[hoveredMonth].rate}% Stabilized
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, height: 175, paddingTop: 18 }}>
                  {MONTHLY_CASES.map((m, i) => {
                    const pct = Math.round((m.cases / maxCases) * 100);
                    const active = hoveredMonth === i;
                    return (
                      <div
                        key={m.month}
                        onMouseEnter={() => setHoveredMonth(i)}
                        onClick={() => setHoveredMonth(i)}
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 6,
                          height: '100%',
                          justifyContent: 'flex-end',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: active ? '#dc0100' : '#6c757d' }}>
                          {m.cases}
                        </span>
                        <div
                          style={{
                            width: '100%',
                            maxWidth: 38,
                            height: `${pct}%`,
                            borderRadius: '10px 10px 4px 4px',
                            background: active
                              ? 'linear-gradient(180deg, #dc0100 0%, #ff4d4d 100%)'
                              : 'linear-gradient(180deg, #09227d 0%, #3b5bdb 100%)',
                            transition: 'all 0.25s ease',
                          }}
                        />
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: active ? '#121d35' : '#6c757d' }}>
                          {m.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 2: Response Speed vs. National ER Average */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#09227d', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Speed Benchmark
                  </div>
                  <h3 style={{ fontSize: 19, marginTop: 2 }}>UrgentCare vs. National ER Avg</h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {SPEED_BENCHMARKS.map((b) => {
                    const ourPct = Math.round((b.ours / 45) * 100);
                    const natPct = Math.round((b.national / 45) * 100);
                    return (
                      <div key={b.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                          <span>{b.label}</span>
                          <span style={{ color: '#dc0100' }}>
                            {b.ours} {b.unit} <span style={{ color: '#94a3b8', fontWeight: 500 }}>vs {b.national}m</span>
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ height: 9, borderRadius: 9999, background: '#e9eeff', overflow: 'hidden' }}>
                            <div style={{ width: `${ourPct}%`, height: '100%', background: '#dc0100', borderRadius: 9999 }} />
                          </div>
                          <div style={{ height: 6, borderRadius: 9999, background: '#eef1f7', overflow: 'hidden' }}>
                            <div style={{ width: `${natPct}%`, height: '100%', background: '#94a3b8', borderRadius: 9999 }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: 12, color: '#6c757d' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: '#dc0100' }} /> UrgentCare EMS
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: '#94a3b8' }} /> National Average
                  </span>
                </div>
              </div>

              {/* Chart 3: Specialty Care Breakdown Donut Chart */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#09227d', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Clinical Specialties
                  </div>
                  <h3 style={{ fontSize: 19, marginTop: 2 }}>Emergency Care Breakdown</h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 16, flexWrap: 'wrap' }}>
                  <svg width="144" height="144" viewBox="0 0 144 144" aria-label="Emergency care specialty breakdown">
                    <circle cx="72" cy="72" r="56" fill="none" stroke="#e9eeff" strokeWidth="18" />
                    {CARE_BREAKDOWN.map((seg) => {
                      const dash = (seg.pct / 100) * donutCircumference;
                      const offset = -((cumulativePct / 100) * donutCircumference);
                      cumulativePct += seg.pct;
                      return (
                        <circle
                          key={seg.label}
                          cx="72"
                          cy="72"
                          r="56"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="18"
                          strokeDasharray={`${dash} ${donutCircumference - dash}`}
                          strokeDashoffset={offset}
                          transform="rotate(-90 72 72)"
                        />
                      );
                    })}
                    <text x="72" y="68" textAnchor="middle" fill="#121d35" fontSize="20" fontWeight="800" fontFamily="Plus Jakarta Sans">
                      24/7
                    </text>
                    <text x="72" y="86" textAnchor="middle" fill="#6c757d" fontSize="11" fontWeight="600">
                      Full ER Care
                    </text>
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {CARE_BREAKDOWN.map((seg) => (
                      <div key={seg.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
                        <span style={{ width: 12, height: 12, borderRadius: 4, background: seg.color, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 700, color: '#121d35' }}>{seg.pct}%</div>
                          <div style={{ fontSize: 12.5, color: '#6c757d' }}>{seg.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Your Health & Safety Accordion + ESI Triage Scale */}
      <section style={{ padding: '72px 0' }}>
        <div className="container">
          <Reveal>
            <div
              className="card section-card-pad"
              style={{
                borderRadius: 24,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <span className="badge badge-red" style={{ marginBottom: 12 }}>
                  Safety &amp; Clinical Standards
                </span>
                <h2 style={{ fontSize: 'clamp(28px, 3vw, 38px)', marginBottom: 24 }}>
                  Your health and safety are our highest priority
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {SAFETY_ITEMS.map((item, idx) => {
                    const isOpen = openIdx === idx;
                    return (
                      <div
                        key={item.title}
                        style={{
                          borderBottom: '1px solid var(--color-border)',
                          paddingBottom: 12,
                        }}
                      >
                        <button
                          onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                          style={{
                            width: '100%',
                            background: 'transparent',
                            border: 'none',
                            padding: '8px 0',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontFamily: 'var(--font-heading)',
                            fontWeight: 700,
                            fontSize: 16,
                            color: isOpen ? '#dc0100' : '#121d35',
                          }}
                        >
                          <span>{item.title}</span>
                          <ChevronDown
                            size={18}
                            style={{
                              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform 0.2s ease',
                            }}
                          />
                        </button>
                        {isOpen && (
                          <p style={{ margin: '4px 0 6px', fontSize: 14.5, color: '#364159' }}>
                            {item.body}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  borderRadius: 20,
                  background: 'linear-gradient(145deg, #09227d 0%, #121d35 100%)',
                  color: '#ffffff',
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 18 }}>
                    ER Triage Priority Scale
                  </span>
                  <span className="badge badge-red">ESI 1–5</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: '#cbd5e1' }}>
                  Patients are prioritized immediately by clinical acuity rather than arrival order.
                </p>
                {[
                  { level: 'Level 1', label: 'Resuscitation', desc: 'Life-threatening — immediate trauma bay', color: '#dc0100' },
                  { level: 'Level 2', label: 'Emergent', desc: 'High risk, chest pain, severe distress', color: '#ea580c' },
                  { level: 'Level 3', label: 'Urgent', desc: 'Stable vitals, multiple diagnostics needed', color: '#d97706' },
                  { level: 'Level 4–5', label: 'Less / Non-Urgent', desc: 'Minor injuries, fever, fast-track care', color: '#16a34a' },
                ].map((row) => (
                  <div
                    key={row.level}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: 'rgba(255,255,255,0.08)',
                      borderLeft: `4px solid ${row.color}`,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13, minWidth: 68, color: '#ffffff' }}>
                      {row.level}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#ffffff' }}>{row.label}</div>
                      <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>{row.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. Patient Stories / Testimonials */}
      <section style={{ padding: '0 0 76px' }}>
        <div className="container">
          <Reveal>
            <div style={{ textAlign: 'center', marginBottom: 34 }}>
              <span className="badge badge-navy" style={{ marginBottom: 10 }}>
                Patient Stories
              </span>
              <h2 style={{ fontSize: 'clamp(26px, 3vw, 38px)' }}>
                Trusted by Families When Every Second Counts
              </h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: 20,
              }}
            >
              {TESTIMONIALS.map((t) => (
                <div key={t.name} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: 3, color: '#f59e0b' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={15} fill="#f59e0b" />
                      ))}
                    </div>
                    <span className="badge badge-red">{t.tag}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 14.5, color: '#364159', flex: 1 }}>
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div style={{ fontWeight: 700, color: '#09227d', fontSize: 14.5 }}>
                    — {t.name}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. 24/7 Red Gradient Emergency Banner */}
      <section style={{ padding: '0 0 84px' }}>
        <div className="container">
          <Reveal delay={80}>
            <div
              style={{
                borderRadius: 24,
                overflow: 'hidden',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                background: 'linear-gradient(110deg, #dc0100 0%, #a50000 100%)',
                color: '#ffffff',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              <div className="banner-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    opacity: 0.9,
                    marginBottom: 10,
                  }}
                >
                  Urgent Care Clinic
                </span>
                <h2 style={{ color: '#ffffff', fontSize: 'clamp(30px, 3.2vw, 42px)', marginBottom: 14 }}>
                  Emergency Care — Open 24/7
                </h2>
                <p style={{ color: '#ffe5e5', fontSize: 16.5, marginBottom: 28, maxWidth: 440 }}>
                  When urgent medical needs arise, our emergency physicians, nurses, and trauma rooms
                  are ready day or night.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  <Link to="/contact" className="btn btn-white">
                    Contact Emergency Desk <ArrowRight size={16} />
                  </Link>
                  <Link to="/doctors" className="btn btn-outline-light">
                    Meet Our Doctors
                  </Link>
                </div>
              </div>

              <div style={{ minHeight: 280 }}>
                <img
                  src="/images/ambulance-banner.jpg"
                  alt="24/7 Emergency Ambulance"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
