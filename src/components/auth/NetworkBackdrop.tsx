export function NetworkBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0B1120]">
      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Restrained radial illumination centered behind the focal anchor */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 48% at 50% 44%, rgba(6,182,212,0.14) 0%, rgba(37,99,235,0.08) 42%, rgba(11,17,32,0) 74%)',
        }}
      />

      {/* Minimal link-graph constellation geometry */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-[0.28]"
      >
        <g stroke="rgba(100,116,139,0.55)" strokeWidth="1">
          <line x1="160" y1="210" x2="360" y2="140" />
          <line x1="360" y1="140" x2="490" y2="290" />
          <line x1="160" y1="210" x2="240" y2="410" />
          <line x1="240" y1="410" x2="490" y2="290" />
          <line x1="1080" y1="170" x2="1280" y2="250" />
          <line x1="1080" y1="170" x2="960" y2="330" />
          <line x1="1280" y1="250" x2="1190" y2="470" />
          <line x1="960" y1="330" x2="1190" y2="470" />
          <line x1="180" y1="690" x2="390" y2="620" />
          <line x1="390" y1="620" x2="510" y2="780" />
          <line x1="1020" y1="710" x2="1230" y2="640" />
          <line x1="1230" y1="640" x2="1320" y2="790" />
          <line x1="1020" y1="710" x2="1190" y2="470" strokeDasharray="4 6" />
          <line x1="240" y1="410" x2="390" y2="620" strokeDasharray="4 6" />
        </g>
        <g>
          <circle cx="160" cy="210" r="3" fill="#38BDF8" fillOpacity="0.65" />
          <circle cx="360" cy="140" r="2.5" fill="#94A3B8" fillOpacity="0.7" />
          <circle cx="490" cy="290" r="3.5" fill="#60A5FA" fillOpacity="0.65" />
          <circle cx="240" cy="410" r="2.5" fill="#94A3B8" fillOpacity="0.6" />
          <circle cx="1080" cy="170" r="3.5" fill="#38BDF8" fillOpacity="0.7" />
          <circle cx="1280" cy="250" r="2.5" fill="#94A3B8" fillOpacity="0.7" />
          <circle cx="960" cy="330" r="3" fill="#60A5FA" fillOpacity="0.65" />
          <circle cx="1190" cy="470" r="3.5" fill="#38BDF8" fillOpacity="0.55" />
          <circle cx="180" cy="690" r="2.5" fill="#94A3B8" fillOpacity="0.55" />
          <circle cx="390" cy="620" r="3" fill="#38BDF8" fillOpacity="0.6" />
          <circle cx="510" cy="780" r="2.5" fill="#94A3B8" fillOpacity="0.5" />
          <circle cx="1020" cy="710" r="3" fill="#60A5FA" fillOpacity="0.6" />
          <circle cx="1230" cy="640" r="2.5" fill="#94A3B8" fillOpacity="0.65" />
          <circle cx="1320" cy="790" r="2.5" fill="#38BDF8" fillOpacity="0.5" />
        </g>
      </svg>

      {/* Edge vignette so content remains crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(11,17,32,0) 45%, rgba(11,17,32,0.88) 100%)',
        }}
      />
    </div>
  );
}
