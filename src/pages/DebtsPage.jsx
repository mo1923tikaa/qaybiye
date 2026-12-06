import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./DebtsPage.css";

export default function DebtsPage({
  date,
  debts = [],
  onPayDebt,
}) {
  const [search, setSearch] = useState("");
  const [payInputs, setPayInputs] = useState({});

  const filteredDebts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return debts;
    return debts.filter(
      (d) =>
        (d.customer || "").toLowerCase().includes(q) ||
        (d.phone || "").toLowerCase().includes(q)
    );
  }, [debts, search]);

  const totals = useMemo(() => {
    const totalDebt = debts.reduce(
      (sum, d) => sum + (Number(d.total) || 0),
      0
    );
    const totalPaid = debts.reduce(
      (sum, d) => sum + (Number(d.paid) || 0),
      0
    );
    const totalRemaining = debts.reduce(
      (sum, d) => sum + (Number(d.remaining) || 0),
      0
    );
    return { totalDebt, totalPaid, totalRemaining };
  }, [debts]);

  const handleAmountChange = (id, value) => {
    setPayInputs((prev) => ({ ...prev, [id]: value }));
  };

  const handlePaySubmit = (e, debt) => {
    e.preventDefault();
    const raw = Number(payInputs[debt.id]);
    const remaining = Number(debt.remaining) || 0;
    if (Number.isNaN(raw) || raw <= 0 || remaining <= 0) return;

    const amountToPay = Math.min(raw, remaining);
    onPayDebt(debt.id, amountToPay);
    setPayInputs((prev) => ({ ...prev, [debt.id]: "" }));
  };

  return (
    <div className="debts-page">
      <PageHeader
        title="Daynta macaamiisha"
        subtitle="La soco daymaha harsan oo diiwaangeli lacagaha la bixiyo."
        date={date}
      />

      <div className="debts-summary-row">
        <div className="debt-mini-card">
          <span>Daynta guud</span>
          <strong>{money(totals.totalDebt)}</strong>
        </div>

        <div className="debt-mini-card">
          <span>La bixiyey</span>
          <strong>{money(totals.totalPaid)}</strong>
        </div>

        <div className="debt-mini-card highlight">
          <span>Harsan</span>
          <strong>{money(totals.totalRemaining)}</strong>
        </div>
      </div>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>
            Liiska daymaha ({filteredDebts.length}) • Harsan:{" "}
            {money(totals.totalRemaining)}
          </h3>
          <input
            type="text"
            className="debt-filter-input"
            aria-label="Raadi magaca ama lambarka macmiilka"
            placeholder="Raadi magac ama lambar.."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="debts-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Macmiilka</th>
                <th>Lambarka</th>
                <th>Taariikhda</th>
                <th>Wadarta</th>
                <th>La bixiyey</th>
                <th>Harsan</th>
                <th>Xaaladda</th>
                <th>Bixi lacag</th>
              </tr>
            </thead>
            <tbody>
              {filteredDebts.map((debt) => {
                const remaining = Number(debt.remaining) || 0;
                const isCleared = remaining <= 0;

                return (
                  <tr key={debt.id}>
                    <td>
                      <strong>{debt.customer || "Macmiil"}</strong>
                    </td>
                    <td>{debt.phone || "—"}</td>
                    <td>{debt.date || date}</td>
                    <td>{money(debt.total)}</td>
                    <td>{money(debt.paid)}</td>
                    <td>
                      <strong>{money(remaining)}</strong>
                    </td>
                    <td>
                      <span className="debt-status-badge">
                        {isCleared ? "Dhammaatay" : "Harsan"}
                      </span>
                    </td>
                    <td>
                      {isCleared ? (
                        <span>—</span>
                      ) : (
                        <form
                          className="debt-pay-form"
                          onSubmit={(e) => handlePaySubmit(e, debt)}
                        >
                          <input
                            type="number"
                            min="0.01"
                            max={remaining}
                            step="0.01"
                            className="debt-pay-input"
                            aria-label={`Lacag ka bixi ${debt.customer}`}
                            value={payInputs[debt.id] ?? ""}
                            onChange={(e) =>
                              handleAmountChange(debt.id, e.target.value)
                            }
                            required
                          />
                          <button
                            type="submit"
                            className="secondary-mini-btn"
                          >
                            Bixi
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredDebts.length === 0 && (
                <tr>
                  <td colSpan="8" className="table-empty">
                    Weli dayn lama diiwaangelin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
