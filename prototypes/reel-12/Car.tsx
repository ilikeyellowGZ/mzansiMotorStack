// Original side profiles. Each silhouette, window and paint treatment belongs to one body style.
const shapes = {
  Hatchback: {
    paint: "#228270", light: "#80d5ac", sky: "#e1eee6", hill: "#c4ded1",
    body: "M35 118 38 90 48 82 56 56 49 51Q81 46 144 51Q166 53 206 83L253 94Q271 97 274 113L276 128 262 135H44L32 127Z",
    glass: "M59 83 65 57Q102 54 144 58Q159 60 193 83Z",
    trim: "M114 55 111 84M122 84V128M197 85 194 127",
  },
  SUV: {
    paint: "#cf622d", light: "#ffb768", sky: "#f6e8d5", hill: "#ecd3b2",
    body: "M22 119 25 78 33 70 44 42Q96 37 160 43L210 74 268 81 281 90 286 126 273 135H30L20 128Z",
    glass: "M41 73 50 49Q105 45 156 50L196 74Z",
    trim: "M85 45 81 76M130 46 130 77M130 77V128M202 76V128",
  },
  Coupé: {
    paint: "#426ba3", light: "#99c9fa", sky: "#e4eaf6", hill: "#cbd9ef",
    body: "M19 118 21 90 54 83Q94 57 137 59Q158 60 206 87Q269 90 282 108L290 133 265 138H28L15 130Z",
    glass: "M68 86Q101 63 137 65Q154 66 192 87Z",
    trim: "M116 64 107 89M107 89 121 129M199 88 192 129",
  },
};

export function Car({ style }: { style: keyof typeof shapes }) {
  const shape = shapes[style];
  return (
    <svg aria-hidden="true" className="art" viewBox="0 0 304 180">
      <rect width="304" height="180" fill={shape.sky} />
      <circle cx="238" cy="51" r="26" fill="#fff" opacity=".85" />
      <path fill={shape.hill} d="M0 68 33 44 76 62 115 48 180 84 233 71 268 53 304 72V143H0Z" />
      <path fill="#fff" opacity=".44" d="M0 96 84 79 198 109 304 85V180H0Z" />
      <ellipse cx="155" cy="149" rx="135" ry="6" fill="#233430" opacity=".17" />
      <path fill={shape.paint} d={shape.body} />
      <path d={shape.body} fill="none" stroke="#18211e" strokeWidth="2" />
      <path d={shape.glass} fill="#233430" stroke="#14201c" strokeWidth="3" />
      <path d={shape.trim} stroke="#172921" strokeOpacity=".65" strokeWidth="2.5" fill="none" />
      <path d="M41 96 241 96 138 103 39 100Z" fill={shape.light} />
      <path d="M42 117 130 126 267 118 263 134H45Z" fill="#13251f" opacity=".45" />
      <path d="M47 134H262" stroke="#192320" strokeWidth="6" />
      <path d="M246 100 263 101 270 109 254 108Z" fill="#fff4ce" />
      <path d="M39 94H55L47 105H37Z" fill="#992f24" />
      <path d="M140 91h11" stroke="#18211e" strokeWidth="3" strokeLinecap="round" />
      {style === "SUV" && <path d="M53 40 61 34H144L153 42" stroke="#18211e" strokeWidth="4" fill="none" />}
      {[75, 231].map((x) => (
        <g key={x} transform={`translate(${x} 128)`}>
          <circle r="25" fill="#17201e" />
          <circle r="16" fill="#85938f" stroke="#e4e9e6" strokeWidth="2" />
          {[0, 72, 144, 216, 288].map((angle) => (
            <path key={angle} d="M0 0 2 -14 -4 -12Z" transform={`rotate(${angle})`} fill="#25312c" />
          ))}
          <circle r="4" fill="#e4e9e6" />
        </g>
      ))}
    </svg>
  );
}
