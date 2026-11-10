"use client";

import { useEffect, useState } from "react";

/**
 * Startup fly-through into a retro fridge. Installed app only (never the website),
 * once per app launch, tap to skip, off when the phone asks for reduced motion.
 *
 * An inline script in <head> (INTRO_BOOT_SCRIPT) decides before first paint and adds
 * `pp-intro` to <html>; CSS then shows the overlay immediately, so there's no flash of the page.
 * Animation lives in globals.css (.pp-intro-*).
 */
export const INTRO_BOOT_SCRIPT = `(function(){try{
var s=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
var r=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var p=/[?&]intro=preview/.test(location.search);
var t=p&&location.search.match(/[?&]t=([0-9.]+)/);
if(t){document.documentElement.classList.add('pp-intro-freeze');document.documentElement.style.setProperty('--pp-t','-'+t[1]+'s');}
if(p||(s&&!r&&!sessionStorage.getItem('pp-intro-played'))){document.documentElement.classList.add('pp-intro');}
}catch(e){}})();`;

const DURATION_MS = 2400;
const STROKE = { stroke: "#2B2240", strokeWidth: 3 };

export function FridgeIntro() {
  const [phase, setPhase] = useState<"on" | "leaving" | "gone">("on");

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("pp-intro") || root.classList.contains("pp-intro-freeze")) return;
    try {
      sessionStorage.setItem("pp-intro-played", "1");
    } catch {
      /* ignore */
    }
    const leave = setTimeout(() => setPhase("leaving"), DURATION_MS - 380);
    const done = setTimeout(() => {
      setPhase("gone");
      root.classList.remove("pp-intro");
    }, DURATION_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, []);

  function skip() {
    setPhase("leaving");
    setTimeout(() => {
      setPhase("gone");
      document.documentElement.classList.remove("pp-intro");
    }, 260);
  }

  if (phase === "gone") return null;

  return (
    <div className={`pp-intro-overlay${phase === "leaving" ? " pp-intro-leaving" : ""}`} onClick={skip} role="presentation" aria-hidden="true">
      <div className="pp-intro-camera">
        <div className="pp-intro-fridge">
          {/* Cabinet, light and shelves of food */}
          <svg viewBox="0 0 200 320" className="pp-intro-svg" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="20" width="160" height="280" rx="26" fill="#5ED6A9" {...STROKE} strokeWidth={4} />
            <rect x="34" y="34" width="132" height="252" rx="16" fill="#FFF3C4" />
            <ellipse className="pp-intro-glow" cx="100" cy="64" rx="74" ry="44" fill="#FFFDF8" />
            <rect x="34" y="112" width="132" height="5" fill="#E9D9A8" />
            <rect x="34" y="188" width="132" height="5" fill="#E9D9A8" />
            {/* top shelf: milk + eggs */}
            <rect x="46" y="66" width="24" height="46" rx="5" fill="#FFFDF8" {...STROKE} />
            <rect x="46" y="66" width="24" height="12" rx="4" fill="#4DB8FF" {...STROKE} />
            <ellipse cx="96" cy="103" rx="9" ry="9" fill="#FFFDF8" {...STROKE} />
            <ellipse cx="117" cy="103" rx="9" ry="9" fill="#FFFDF8" {...STROKE} />
            <ellipse cx="138" cy="103" rx="9" ry="9" fill="#FFFDF8" {...STROKE} />
            {/* middle shelf: tomato, cheese, jam jar */}
            <circle cx="60" cy="171" r="16" fill="#FF6B57" {...STROKE} />
            <path d="M55 155 q5 -7 10 0" fill="none" {...STROKE} />
            <path d="M86 188 l26 -28 l20 28 z" fill="#FFC93C" {...STROKE} strokeLinejoin="round" />
            <circle cx="104" cy="178" r="3" fill="#E0A800" />
            <circle cx="117" cy="172" r="2.5" fill="#E0A800" />
            <rect x="140" y="152" width="20" height="36" rx="6" fill="#B48CFF" {...STROKE} />
            <rect x="138" y="148" width="24" height="8" rx="3" fill="#FFFDF8" {...STROKE} />
            {/* crisper drawer with greens */}
            <path d="M58 250 q6 -26 14 0 M80 250 q7 -30 15 0 M104 250 q6 -24 14 0 M126 250 q6 -20 13 0" stroke="#2E9E74" strokeWidth="6" fill="none" strokeLinecap="round" />
            <rect x="44" y="222" width="112" height="44" rx="12" fill="#FFFDF8" fillOpacity="0.55" {...STROKE} />
          </svg>

          {/* Door: an HTML layer so it can swing open in real 3D (works on iPhone too) */}
          <div className="pp-intro-door">
            <svg viewBox="0 0 200 320" className="pp-intro-svg" xmlns="http://www.w3.org/2000/svg">
              <rect x="20" y="20" width="160" height="280" rx="26" fill="#5ED6A9" {...STROKE} strokeWidth={4} />
              <rect x="20" y="20" width="160" height="96" rx="26" fill="#6FE0B5" />
              <rect x="24" y="116" width="152" height="5" fill="#2B2240" opacity="0.18" />
              <rect x="150" y="56" width="11" height="44" rx="5.5" fill="#FFFDF8" {...STROKE} />
              <rect x="150" y="140" width="11" height="70" rx="5.5" fill="#FFFDF8" {...STROKE} />
              <circle cx="62" cy="72" r="13" fill="#FFC93C" {...STROKE} />
              <path d="M56 72 l4 4 l8 -8" fill="none" stroke="#2B2240" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <g transform="rotate(-6 72 180)">
                <rect x="48" y="160" width="50" height="40" rx="6" fill="#FFFDF8" {...STROKE} />
                <path d="M56 172 h32 M56 182 h22 M56 191 h28" stroke="#B48CFF" strokeWidth="3" strokeLinecap="round" />
                <circle cx="73" cy="160" r="5" fill="#FF6B57" {...STROKE} />
              </g>
            </svg>
          </div>
        </div>
        <p className="pp-intro-title">Pantry Pal</p>
      </div>
      <p className="pp-intro-skip">Tap to skip</p>
    </div>
  );
}
