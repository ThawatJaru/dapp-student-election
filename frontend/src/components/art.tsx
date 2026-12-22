// School-style artwork drawn as inline SVG (no image files needed).

/** Shield crest with a ballot tick, used in the header and on the login page. */
export function Crest({ size = 44 }: { size?: number }) {
    return (
      <svg width={size} height={size * 1.15} viewBox="0 0 80 92" aria-hidden="true">
        <path d="M40 2 L76 12 V44 C76 68 60 82 40 90 C20 82 4 68 4 44 V12 Z" fill="#0b2a5b" stroke="#e3b23c" strokeWidth="4" />
        <path d="M40 10 L68 18 V44 C68 63 56 74 40 81 C24 74 12 63 12 44 V18 Z" fill="none" stroke="#e3b23c" strokeWidth="1.5" opacity="0.6" />
        <rect x="22" y="36" width="36" height="28" rx="3" fill="#ffffff" />
        <rect x="30" y="32" width="20" height="5" rx="1.5" fill="#e3b23c" />
        <path d="M30 50 L37 57 L51 42" fill="none" stroke="#0b2a5b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M26 22 L40 16 L54 22 L40 28 Z" fill="#e3b23c" />
      </svg>
    )
  }
  
  /** Ballot box with papers and confetti, for the login hero. */
  export function BallotIllustration() {
    return (
      <svg className="hero-art" viewBox="0 0 320 260" aria-hidden="true">
        <circle cx="160" cy="140" r="110" fill="#ffffff" opacity="0.08" />
        <circle cx="160" cy="140" r="80" fill="#ffffff" opacity="0.07" />
        {/* confetti */}
        <rect x="40" y="40" width="10" height="10" rx="2" fill="#e3b23c" transform="rotate(20 45 45)" />
        <rect x="270" y="60" width="8" height="8" rx="2" fill="#ef6f6c" transform="rotate(-15 274 64)" />
        <circle cx="285" cy="170" r="5" fill="#4fc3a1" />
        <circle cx="30" cy="160" r="6" fill="#ef6f6c" />
        <rect x="250" y="20" width="6" height="14" rx="2" fill="#4fc3a1" transform="rotate(35 253 27)" />
        <rect x="70" y="210" width="6" height="14" rx="2" fill="#e3b23c" transform="rotate(-30 73 217)" />
        {/* paper going in */}
        <g transform="rotate(-8 160 70)">
          <rect x="120" y="30" width="80" height="96" rx="6" fill="#ffffff" />
          <rect x="132" y="44" width="56" height="6" rx="3" fill="#cfd8e6" />
          <rect x="132" y="58" width="40" height="6" rx="3" fill="#cfd8e6" />
          <circle cx="140" cy="84" r="7" fill="none" stroke="#0b2a5b" strokeWidth="3" />
          <path d="M136 84 L139.5 87.5 L145 80" fill="none" stroke="#e3b23c" strokeWidth="3" strokeLinecap="round" />
          <rect x="152" y="81" width="30" height="6" rx="3" fill="#cfd8e6" />
          <circle cx="140" cy="106" r="7" fill="none" stroke="#0b2a5b" strokeWidth="3" />
          <rect x="152" y="103" width="24" height="6" rx="3" fill="#cfd8e6" />
        </g>
        {/* box */}
        <path d="M70 130 H250 L236 236 H84 Z" fill="#e3b23c" />
        <path d="M70 130 H250 L246 160 H74 Z" fill="#f2c95b" />
        <rect x="120" y="136" width="80" height="10" rx="5" fill="#0b2a5b" />
        <rect x="132" y="180" width="56" height="34" rx="6" fill="#0b2a5b" />
        <path d="M148 197 L156 205 L172 189" fill="none" stroke="#e3b23c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  
  export function AdminIcon() {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="20" fill="#0b2a5b" />
        <path d="M12 26 V17 L20 12 L28 17 V26" fill="none" stroke="#e3b23c" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="11" y="26" width="18" height="3" rx="1" fill="#e3b23c" />
        <path d="M16 26 V19 M20 26 V19 M24 26 V19" stroke="#ffffff" strokeWidth="2" />
      </svg>
    )
  }
  
  export function StudentIcon() {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="20" fill="#e3b23c" />
        <path d="M8 16 L20 10 L32 16 L20 22 Z" fill="#0b2a5b" />
        <path d="M13 19 V25 C13 27 16.5 29 20 29 C23.5 29 27 27 27 25 V19" fill="none" stroke="#0b2a5b" strokeWidth="2.5" />
        <path d="M31 16 V23" stroke="#0b2a5b" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  
  const AVATAR_COLORS = ['#0b2a5b', '#c0392b', '#1e8e6e', '#7b3fa0', '#d4880f']
  
  /** Round initials badge for a candidate. */
  export function Avatar({ name, id }: { name: string; id: bigint }) {
    const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
    return (
      <span className="avatar" style={{ background: AVATAR_COLORS[Number(id) % AVATAR_COLORS.length] }} aria-hidden="true">
        {initials}
      </span>
    )
  }
  