type TruPose = "thinking" | "asking" | "success" | "cannot-add";

export default function TruMascot({
  className = "",
  pose = "success",
}: {
  className?: string;
  pose?: TruPose;
}) {
  const badgeColor = pose === "cannot-add" ? "#B54747" : "#22A06B";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 260"
      role="img"
      aria-label={`Tru, ${pose === "cannot-add" ? "cannot add that" : pose}`}
      className={className}
    >
      <title>{`Tru ${pose === "cannot-add" ? "cannot add that" : pose}`}</title>
      <ellipse cx="120" cy="246" rx="52" ry="7" fill="#8A97B0" opacity="0.25" />
      <g>
        <path
          d="M60 112 Q40 126 44 148"
          fill="none"
          stroke="#8A97B0"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="44" cy="152" r="7" fill="#FFFFFF" stroke="#8A97B0" strokeWidth="3" />
        <path
          d="M180 108 Q206 96 210 70"
          fill="none"
          stroke="#8A97B0"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="211" cy="63" r="7" fill="#FFFFFF" stroke="#8A97B0" strokeWidth="3" />
        <path d="M98 192 V222" fill="none" stroke="#8A97B0" strokeWidth="6" strokeLinecap="round" />
        <path
          d="M142 192 V222"
          fill="none"
          stroke="#8A97B0"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <ellipse cx="94" cy="230" rx="13" ry="7" fill="#1F2837" />
        <ellipse cx="146" cy="230" rx="13" ry="7" fill="#1F2837" />
        <path
          d="M72 20 H146 L180 54 V180 Q180 192 168 192 H72 Q60 192 60 180 V32 Q60 20 72 20 Z"
          fill="#FFFFFF"
          stroke="#1F2837"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M146 20 V44 Q146 54 156 54 H180 Z"
          fill="#E2E7F0"
          stroke="#1F2837"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="76" y="126" width="68" height="7" rx="3.5" fill="#E2E7F0" />
        <rect x="76" y="140" width="52" height="7" rx="3.5" fill="#E2E7F0" />
        <rect x="76" y="154" width="60" height="7" rx="3.5" fill="#E2E7F0" />
        <circle cx="100" cy="80" r="6.5" fill="#1F2837" />
        <circle cx="102" cy="77" r="2" fill="#FFFFFF" />
        <circle cx="140" cy="80" r="6.5" fill="#1F2837" />
        <circle cx="142" cy="77" r="2" fill="#FFFFFF" />
        <circle cx="88" cy="100" r="7" fill="#FFB4C6" opacity="0.7" />
        <circle cx="152" cy="100" r="7" fill="#FFB4C6" opacity="0.7" />
        <path
          d="M106 98 Q120 114 134 98"
          fill="none"
          stroke="#1F2837"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {pose === "thinking" ? (
          <g fill="#277083">
            <circle cx="160" cy="42" r="4" />
            <circle cx="173" cy="32" r="3" />
            <circle cx="184" cy="24" r="2" />
          </g>
        ) : null}
        {pose === "asking" ? (
          <path
            d="M126 98 Q134 89 144 98"
            fill="none"
            stroke="#1F2837"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        ) : null}
        <circle cx="152" cy="164" r="15" fill={badgeColor} />
        {pose === "success" ? (
          <path
            d="M144 164 L150 170 L160 157"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : pose === "thinking" ? (
          <g fill="#FFFFFF">
            <circle cx="146" cy="164" r="2" />
            <circle cx="152" cy="164" r="2" />
            <circle cx="158" cy="164" r="2" />
          </g>
        ) : pose === "asking" ? (
          <text x="152" y="170" fill="#FFFFFF" fontSize="20" fontWeight="700" textAnchor="middle">
            ?
          </text>
        ) : (
          <path
            d="M152 155 V165 M152 171 V172"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
}
