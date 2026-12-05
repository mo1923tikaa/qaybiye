import React from "react";

export default function PageHeader({ title, subtitle, date, children }) {
  return (
    <header
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        flexWrap: "wrap",
        width: "100%",
        paddingBottom: "10px",
        borderBottom: "1px solid #fce7f3",
        boxSizing: "border-box",
        textAlign: "left",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: "3px",
          flex: "1 1 280px",
          minWidth: 0,
          textAlign: "left",
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: "20px",
            fontWeight: 800,
            color: "#111827",
            lineHeight: 1.25,
            textAlign: "left",
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              fontWeight: 400,
              color: "#6b7280",
              lineHeight: 1.35,
              textAlign: "left",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: "8px",
          marginLeft: "auto",
          flexShrink: 0,
        }}
      >
        {children}
        {date && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              backgroundColor: "#ffffff",
              border: "1px solid #fecdd3",
              color: "#be123c",
              padding: "6px 12px",
              borderRadius: "10px",
              fontSize: "12px",
              fontWeight: 700,
              lineHeight: 1.2,
              whiteSpace: "nowrap",
            }}
          >
            📅 {date}
          </span>
        )}
      </div>
    </header>
  );
}
