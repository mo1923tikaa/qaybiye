import React from "react";

export default function StatCard({ title, value, note, icon }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "8px",
        width: "100%",
        backgroundColor: "#ffffff",
        border: "1px solid #fecdd3",
        borderRadius: "14px",
        padding: "14px 16px",
        boxSizing: "border-box",
        textAlign: "left",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          width: "100%",
        }}
      >
        <span
          style={{
            display: "block",
            fontSize: "13px",
            fontWeight: 700,
            color: "#374151",
            lineHeight: 1.3,
          }}
        >
          {title}
        </span>
        {icon && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "30px",
              height: "30px",
              borderRadius: "9px",
              backgroundColor: "#fff1f2",
              color: "#e11d48",
              fontSize: "15px",
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
        )}
      </div>

      <div
        style={{
          display: "block",
          width: "100%",
          fontSize: "22px",
          fontWeight: 800,
          color: "#111827",
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>

      {note && (
        <div
          style={{
            display: "block",
            width: "100%",
            fontSize: "12px",
            color: "#6b7280",
            lineHeight: 1.35,
          }}
        >
          {note}
        </div>
      )}
    </div>
  );
}
