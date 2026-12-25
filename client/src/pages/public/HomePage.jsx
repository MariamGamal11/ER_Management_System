import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Activity,
  ShieldCheck,
  ChevronDown,
  BedDouble,
  Building2,
  Stethoscope,
  Ambulance,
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
  const typedText = useTypewriter(TYPEWRITER_PHRASES);

  useEffect(() => {
    apiRequest('/public/summary')
      .then(setSummary)
      .catch(() => setSummary(null));
  }, []);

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
          paddingTop: 120,
        }}
      >
        {/* Background Clinical Image + Royal Navy Overlay */}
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

        {/* Centered Hero Content */}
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
              fontSize: 'clamp(40px, 5.6vw, 72px)',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              marginBottom: 22,
            }}
          >
            <span style={{ display: 'block' }}>24/7 Trusted</span>
            <span
              style={{
                display: 'block',
                color: '#ff1f1f',
                minHeight: '1.15em',
              }}
            >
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
            <Link to="/departments" className="btn btn-outline-light" style={{ padding: '15px 32px', fontSize: 16 }}>
              Explore Departments
            </Link>
          </div>
        </div>

        {/* Bottom Feature Strip inside Hero (matching template bottom bar) */}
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

      {/* 3. Live ER Snapshot Strip (from MySQL) */}
      <section style={{ padding: '72px 0', background: 'var(--color-alternate)' }}>
        <div className="container">
          <Reveal>
            <div style={{ textAlign: 'center', marginBottom: 36 }}>
              <span className="badge badge-navy" style={{ marginBottom: 10 }}>
                <span className="live-dot" /> Live Hospital Status
              </span>
              <h2 style={{ fontSize: 'clamp(28px, 3vw, 40px)' }}>
                Real-Time Emergency Readiness
              </h2>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 20,
              }}
            >
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: 'var(--color-blue-soft)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Building2 size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    {summary ? summary.departments : '3'}
                  </div>
                  <div style={{ fontSize: 14, color: '#6c757d' }}>Clinical Departments</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: '#e6f7ee',
                    color: '#0f7a43',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BedDouble size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    {summary ? `${summary.available_beds} / ${summary.total_beds}` : '4 / 6'}
                  </div>
                  <div style={{ fontSize: 14, color: '#6c757d' }}>Available ER Beds</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: 'var(--color-red-soft)',
                    color: 'var(--color-accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Stethoscope size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    {summary ? summary.doctors : '3'}
                  </div>
                  <div style={{ fontSize: 14, color: '#6c757d' }}>On-Duty Physicians</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: '#fff4db',
                    color: '#a15c00',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Clock size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#121d35', fontFamily: 'var(--font-heading)' }}>
                    {summary ? summary.active_visits : '2'}
                  </div>
                  <div style={{ fontSize: 14, color: '#6c757d' }}>Active ER Visits</div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. Your Health & Safety Accordion + ESI Triage Scale */}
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

      {/* 5. 24/7 Red Gradient Emergency Banner */}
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
