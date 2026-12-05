import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./ExpensesPage.css";

function getDaysElapsed(startDateStr, currentDateStr) {
  if (!startDateStr || !currentDateStr) return 0;
  const start = new Date(startDateStr);
  const current = new Date(currentDateStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(current.getTime())) {
    return 0;
  }
  return Math.max(0, Math.floor((current - start) / (1000 * 60 * 60 * 24)));
}

export default function ExpensesPage({
  date,
  expenses = [],
  addExpense,
  deleteExpense,
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("monthly");
  const [filter, setFilter] = useState("");

  const filteredExpenses = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (exp) =>
        (exp.title || "").toLowerCase().includes(q) ||
        (exp.type || "").toLowerCase().includes(q)
    );
  }, [expenses, filter]);

  const totals = useMemo(() => {
    const dailyTotal = expenses
      .filter((e) => e.type === "daily")
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const monthlyDueTotal = expenses
      .filter(
        (e) => e.type === "monthly" && getDaysElapsed(e.date, date) >= 30
      )
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const monthlyPendingTotal = expenses
      .filter(
        (e) => e.type === "monthly" && getDaysElapsed(e.date, date) < 30
      )
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    return {
      dailyTotal,
      monthlyDueTotal,
      monthlyPendingTotal,
    };
  }, [expenses, date]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numAmount = Number(amount);
    if (!cleanTitle || Number.isNaN(numAmount) || numAmount <= 0) return;

    addExpense({
      title: cleanTitle,
      amount: numAmount,
      type,
      date,
    });

    setTitle("");
    setAmount("");
    setType("monthly");
  };

  return (
    <div className="expenses-page">
      <PageHeader
        title="Kharashaadka ganacsiga"
        subtitle="Diiwaangeli kharashka maalinlaha ah iyo kan bille ah (sida kirada iyo mushaharka)."
        date={date}
      />

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Ku dar kharash cusub</h3>
          <small>
            La jaray: <strong>{money(totals.dailyTotal + totals.monthlyDueTotal)}</strong>{" "}
            | Bille sugaya: <strong>{money(totals.monthlyPendingTotal)}</strong>
          </small>
        </div>

        <form className="expense-form" onSubmit={handleSubmit}>
          <div className="expense-field">
            <label htmlFor="expense-title">Nooca kharashka</label>
            <input
              id="expense-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="expense-field">
            <label htmlFor="expense-amount">Qiimaha ($)</label>
            <input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="expense-field">
            <label htmlFor="expense-type">Muddada kharashka</label>
            <select
              id="expense-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="monthly">Bille (30 maalmood)</option>
              <option value="daily">Maalinle</option>
            </select>
          </div>

          <button type="submit" className="primary-btn expense-submit-btn">
            + Diwaangeli
          </button>
        </form>
      </section>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Liiska kharashaadka ({filteredExpenses.length})</h3>
          <input
            type="text"
            className="expense-filter-input"
            aria-label="Raadi kharash"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>

        <div className="expenses-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kharashka</th>
                <th>Muddada</th>
                <th>Taariikhda</th>
                <th>Qiimaha</th>
                <th>Xaaladda</th>
                <th>Ficil</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((exp) => {
                const isMonthly = exp.type === "monthly";
                const daysPassed = getDaysElapsed(exp.date, date);
                const isDue = !isMonthly || daysPassed >= 30;

                return (
                  <tr key={exp.id}>
                    <td>
                      <strong>{exp.title}</strong>
                    </td>
                    <td>
                      <span className="expense-type-badge">
                        {isMonthly ? "Bille" : "Maalinle"}
                      </span>
                    </td>
                    <td>{exp.date || date}</td>
                    <td>
                      <strong className="expense-amount-text">
                        {money(exp.amount)}
                      </strong>
                    </td>
                    <td>
                      {isMonthly ? (
                        isDue ? (
                          <span className="expense-status-due">La jaray</span>
                        ) : (
                          <span className="expense-status-pending">
                            {daysPassed}/30 maalmood
                          </span>
                        )
                      ) : (
                        <span className="expense-status-due">Maalinle</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="secondary-mini-btn"
                        onClick={() => deleteExpense(exp.id)}
                      >
                        Tir
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan="6" className="table-empty">
                    Weli kharash lama diiwaangelin.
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
