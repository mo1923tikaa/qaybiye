import React, { useMemo, useRef, useState } from "react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { money } from "../utils/helpers";
import "./ReportsPage.css";

function isMonthlyExpenseDue(expense, currentDateStr) {
  if (expense?.type !== "monthly") return false;
  if (!expense?.date || !currentDateStr) return false;

  const start = new Date(expense.date);
  const current = new Date(currentDateStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(current.getTime())) {
    return false;
  }

  const diffDays = Math.floor((current - start) / (1000 * 60 * 60 * 24));
  return diffDays >= 30;
}

export default function ReportsPage({
  date,
  sales = [],
  expenses = [],
  products = [],
  debts = [],
  capital = 0,
  setCapital,
  backupData,
  onRestoreBackup,
}) {
  const [capitalInput, setCapitalInput] = useState("");
  const fileInputRef = useRef(null);

  const summary = useMemo(() => {
    const totalSales = sales.reduce(
      (sum, s) => sum + (Number(s.total) || 0),
      0
    );

    const totalCostOfGoodsSold = sales.reduce((sum, s) => {
      if (typeof s.cost === "number") return sum + s.cost;
      if (Array.isArray(s.items)) {
        return (
          sum +
          s.items.reduce(
            (sub, item) =>
              sub + (Number(item.cost) || 0) * (Number(item.qty) || 0),
            0
          )
        );
      }
      return sum;
    }, 0);

    const deductibleExpenses = expenses
      .filter((exp) =>
        exp?.type === "monthly" ? isMonthlyExpenseDue(exp, date) : true
      )
      .reduce((sum, exp) => sum + (Number(exp?.amount) || 0), 0);

    const pendingMonthlyExpenses = expenses
      .filter((exp) => exp?.type === "monthly" && !isMonthlyExpenseDue(exp, date))
      .reduce((sum, exp) => sum + (Number(exp?.amount) || 0), 0);

    const netProfit = totalSales - totalCostOfGoodsSold - deductibleExpenses;

    const totalRemainingDebt = debts.reduce(
      (sum, d) => sum + (Number(d.remaining) || 0),
      0
    );

    const cashCollected = Math.max(0, totalSales - totalRemainingDebt);

    const inventoryValue = products.reduce(
      (sum, p) => sum + (Number(p.cost) || 0) * (Number(p.stock) || 0),
      0
    );

    return {
      totalSales,
      totalCostOfGoodsSold,
      deductibleExpenses,
      pendingMonthlyExpenses,
      netProfit,
      totalRemainingDebt,
      cashCollected,
      inventoryValue,
    };
  }, [sales, expenses, debts, products, date]);

  const topSoldProducts = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      if (!Array.isArray(s.items)) return;
      s.items.forEach((item) => {
        const key = item.name || "Alaab";
        if (!map[key]) {
          map[key] = { name: key, qty: 0, revenue: 0, profit: 0 };
        }
        const qty = Number(item.qty) || 0;
        const rev = (Number(item.price) || 0) * qty;
        const cost = (Number(item.cost) || 0) * qty;
        map[key].qty += qty;
        map[key].revenue += rev;
        map[key].profit += rev - cost;
      });
    });

    return Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [sales]);

  const handleSaveCapital = (e) => {
    e.preventDefault();
    if (capitalInput === "") return;
    const val = Math.max(0, Number(capitalInput) || 0);
    setCapital(val);
    setCapitalInput("");
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qaybiye-backup-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result);
        onRestoreBackup(parsed);
      } catch (err) {
        console.error("Invalid backup JSON:", err);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="reports-page">
      <PageHeader
        title="Xisaabta guud"
        subtitle="Warbixinta dhaqaalaha, faa'iidada saafiga ah, iyo kaydka xogta ganacsigaaga."
        date={date}
      />

      <div className="reports-stats-grid">
        <StatCard
          title="Iibka guud"
          value={money(summary.totalSales)}
          note={`${sales.length} biil oo la jaray`}
          icon="🛒"
        />
        <StatCard
          title="Lacagta la qabtay"
          value={money(summary.cashCollected)}
          note={`Dayn maqan: ${money(summary.totalRemainingDebt)}`}
          icon="💵"
        />
        <StatCard
          title="Kharashaadka la jaray"
          value={money(summary.deductibleExpenses)}
          note={`Bille sugaya: ${money(summary.pendingMonthlyExpenses)}`}
          icon="🧾"
        />
        <StatCard
          title="Faa'iidada saafiga ah"
          value={money(summary.netProfit)}
          note="Iibka − qiimaha alaabta − kharashka la jaray"
          icon="📈"
        />
      </div>

      <div className="reports-bottom-grid">
        <section className="reports-card capital-card">
          <div className="capital-icon">🏦</div>
          <h3>Raasamaalka ganacsiga</h3>
          <p>Geli raasamaalka aad ganacsiga ku bilowday si aad ula socoto koboca.</p>

          <div className="capital-amount">{money(capital)}</div>
          <small className="capital-sub">
            Qiimaha kaydka hadda yaalla: <strong>{money(summary.inventoryValue)}</strong>
          </small>

          <form className="capital-form" onSubmit={handleSaveCapital}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={capitalInput}
              onChange={(e) => setCapitalInput(e.target.value)}
              required
            />
            <button type="submit" className="primary-btn">
              Cusboonaysii
            </button>
          </form>

          <div className="backup-box">
            <span>Kaydinta xogta (Backup):</span>
            <div className="backup-actions">
              <button
                type="button"
                className="secondary-mini-btn"
                onClick={handleDownloadBackup}
              >
                ↓ Soo degso xogta
              </button>
              <button
                type="button"
                className="secondary-mini-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                ↑ Soo celi xogta
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: "none" }}
                onChange={handleFileUpload}
              />
            </div>
          </div>
        </section>

        <section className="reports-card">
          <div className="panel-heading">
            <h3>Alaabta ugu iibka badan (Top 5)</h3>
            <small>{products.length} nooc oo kayd ah</small>
          </div>

          <div className="reports-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Alaabta</th>
                  <th>La iibiyey</th>
                  <th>Iibka guud</th>
                  <th>Faa'iido</th>
                </tr>
              </thead>
              <tbody>
                {topSoldProducts.map((item) => (
                  <tr key={item.name}>
                    <td>
                      <strong>{item.name}</strong>
                    </td>
                    <td>{item.qty} xabo</td>
                    <td>{money(item.revenue)}</td>
                    <td>
                      <strong className="top-profit-text">
                        {money(item.profit)}
                      </strong>
                    </td>
                  </tr>
                ))}

                {topSoldProducts.length === 0 && (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      Weli iib lama diiwaangelin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
