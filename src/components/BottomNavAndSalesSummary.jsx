import React from "react";

export function SalesSummaryStrip({
  todaySales = 0,
  grossSales = 0,
  netProfitOrLoss = 0,
  missingDebtTotal = 0,
  onOpenDebts,
}) {
  const isLoss = Number(netProfitOrLoss) < 0;
  const netLabel = isLoss ? "Khasaare" : "Faa'iidada saafiga ah";
  const netAmount = Math.abs(Number(netProfitOrLoss) || 0).toFixed(2);

  return (
    <div className="sales-summary-grid">
      <div className="sales-summary-card">
        <div className="sales-summary-label">Iibka maanta</div>
        <div className="sales-summary-value">${(Number(todaySales) || 0).toFixed(2)}</div>
      </div>

      <div className="sales-summary-card">
        <div className="sales-summary-label">Iibka guud</div>
        <div className="sales-summary-value">${(Number(grossSales) || 0).toFixed(2)}</div>
      </div>

      <div className="sales-summary-card">
        <div className="sales-summary-label">{netLabel}</div>
        <div className={`sales-summary-value ${isLoss ? "loss" : "profit"}`}>
          {isLoss ? "-" : ""}${netAmount}
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        className="sales-summary-card sales-summary-debt-card"
        onClick={() => onOpenDebts && onOpenDebts()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (onOpenDebts) onOpenDebts();
          }
        }}
      >
        <div className="sales-summary-label">Daynta ka maqan</div>
        <div className="sales-summary-value debt">
          ${(Number(missingDebtTotal) || 0).toFixed(2)}
        </div>
      </div>
    </div>
  );
}

export function BottomNavBar({ activeTab, onSelectTab, items }) {
  return (
    <nav className="bottom-nav" aria-label="Bogagga">
      <div className="bottom-nav-inner">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`bottom-nav-btn ${isActive ? "active" : ""}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
