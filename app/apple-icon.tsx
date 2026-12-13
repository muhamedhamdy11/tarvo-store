import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#08080a",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 130,
            height: 130,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 35% 30%, rgba(201,173,139,0.28), rgba(8,8,10,0) 70%)",
            display: "flex",
          }}
        />
        {/* T mark: bar, stem, curved tail, needle eye */}
        <div style={{ position: "relative", width: 86, height: 92, display: "flex" }}>
          <div
            style={{
              position: "absolute",
              left: 6,
              right: 6,
              top: 6,
              height: 3,
              background: "#f6f2ea",
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 41.5,
              top: 6,
              width: 3,
              height: 78,
              background: "#f6f2ea",
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 41.5,
              top: 44,
              width: 28,
              height: 36,
              borderRight: "3px solid #f6f2ea",
              borderBottom: "3px solid #f6f2ea",
              borderBottomRightRadius: 30,
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 35,
              top: 38,
              width: 11,
              height: 11,
              borderRadius: "50%",
              border: "2px solid #08080a",
              background: "#c9ad8b",
              display: "flex",
            }}
          />
        </div>
      </div>
    ),
    size
  );
}
