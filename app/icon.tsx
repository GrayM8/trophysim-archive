import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          viewBox="4 4 24 24"
          width={56}
          height={56}
          fill="#BA7517"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M8 5 h16 v7 a8 8 0 0 1 -16 0 z" />
          <path d="M8 7 q-3 0 -3 3 t3 3 v-1.5 q-1.5 0 -1.5 -1.5 t1.5 -1.5 z" />
          <path d="M24 7 q3 0 3 3 t-3 3 v-1.5 q1.5 0 1.5 -1.5 t-1.5 -1.5 z" />
          <rect x="14" y="20" width="4" height="4" />
          <rect x="10" y="24" width="12" height="3" rx="0.5" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
