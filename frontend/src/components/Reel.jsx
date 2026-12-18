const BULBS = 16;
const HOLES = [0, 60, 120, 180, 240, 300];

const Reel = () => (
  <div
    className="fade-up relative mx-auto size-72 justify-self-center"
    style={{ "--d": "400ms" }}
    aria-hidden="true"
  >
    {Array.from({ length: BULBS }, (_, i) => (
      <span
        key={i}
        className="bulb"
        style={{ "--a": `${(360 / BULBS) * i}deg`, "--i": i }}
      />
    ))}

    <svg viewBox="0 0 200 200" className="reel-spin absolute inset-6">
      <circle cx="100" cy="100" r="96" fill="#221b2e" stroke="#3b314b" strokeWidth="4" />
      {HOLES.map((deg) => (
        <circle
          key={deg}
          cx="100"
          cy="52"
          r="17"
          fill="#17121f"
          stroke="#3b314b"
          strokeWidth="2"
          transform={`rotate(${deg} 100 100)`}
        />
      ))}
      <circle cx="100" cy="100" r="22" fill="#17121f" stroke="#ffc247" strokeWidth="3" />
      <circle cx="100" cy="100" r="7" fill="#ffc247" />
    </svg>
  </div>
);

export default Reel;