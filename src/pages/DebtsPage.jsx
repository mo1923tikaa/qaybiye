import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./DebtsPage.css";

export default function DebtsPage({
  date,
  debts = [],
  supplierDebts = [],
  onPayDebt,
  onAddSupplierDebt,
  onPaySupplierDebt,
  onDeleteSupplierDebt,
}) {
  const [search, setSearch] = useState("");
  const [payInputs, setPayInputs] = useState({});

  const [wholesalerName, setWholesalerName] = useState("");
  const [wholesalerPhone, setWholesalerPhone] = useState("");
  const [wholesalerTotal, setWholesalerTotal] = useState("");
  const [wholesalerPaid, setWholesalerPaid] = useState("");
  const [wholesalerNote, setWholesalerNote] = useState("");
  const [supplierPayInputs, setSupplierPayInputs] = useState({});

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

  const supplierTotals = useMemo(() => {
    const totalOwed = supplierDebts.reduce(
      (sum, sd) => sum + (Number(sd.total) || 0),
      0
    );
    const paidOwed = supplierDebts.reduce(
      (sum, sd) => sum + (Number(sd.paid) || 0),
      0
    );
    const remainingOwed = supplierDebts.reduce(
      (sum, sd) => sum + (Number(sd.remaining) || 0),
      0
    );
    return { totalOwed, paidOwed, remainingOwed };
  }, [supplierDebts]);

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

  const handleSupplierDebtSubmit = (e) => {
    e.preventDefault();
    const totalVal = Number(wholesalerTotal);
    if (!wholesalerName.trim() || Number.isNaN(totalVal) || totalVal <= 0) return;

    const paidVal =
      wholesalerPaid === "" ? 0 : Math.max(0, Number(wholesalerPaid) || 0);

    if (onAddSupplierDebt) {
      onAddSupplierDebt({
        date,
        wholesaler: wholesalerName.trim(),
        phone: wholesalerPhone.trim(),
        total: totalVal,
        paid: Math.min(totalVal, paidVal),
        note: wholesalerNote.trim(),
      });
    }

    setWholesalerName("");
    setWholesalerPhone("");
    setWholesalerTotal("");
    setWholesalerPaid("");
    setWholesalerNote("");
  };

  const handleSupplierPaySubmit = (e, sd) => {
    e.preventDefault();
    const raw = Number(supplierPayInputs[sd.id]);
    const remaining = Number(sd.remaining) || 0;
    if (Number.isNaN(raw) || raw <= 0 || remaining <= 0 || !onPaySupplierDebt) return;

    onPaySupplierDebt(sd.id, Math.min(raw, remaining));
    setSupplierPayInputs((prev) => ({ ...prev, [sd.id]: "" }));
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

      <section className="content-panel supplier-debts-section">
        <div className="panel-heading">
          <h3>
            Daynta lagugu leeyahay (Tukaanka jumlada) • Harsan:{" "}
            {money(supplierTotals.remainingOwed)}
          </h3>
        </div>

        <form className="supplier-debt-form" onSubmit={handleSupplierDebtSubmit}>
          <div className="supplier-debt-grid">
            <div className="checkout-field">
              <label htmlFor="wholesaler-name">Magaca tukaanka jumlada</label>
              <input
                id="wholesaler-name"
                type="text"
                placeholder="Tusaale: Jumlada Al-Xikma"
                value={wholesalerName}
                onChange={(e) => setWholesalerName(e.target.value)}
                required
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="wholesaler-phone">Lambarka jumlada</label>
              <input
                id="wholesaler-phone"
                type="tel"
                placeholder="Lambarka taleefanka..."
                value={wholesalerPhone}
                onChange={(e) => setWholesalerPhone(e.target.value)}
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="wholesaler-total">Wadarta daynta ($)</label>
              <input
                id="wholesaler-total"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={wholesalerTotal}
                onChange={(e) => setWholesalerTotal(e.target.value)}
                required
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="wholesaler-paid">Lacagta la bixiyey ($)</label>
              <input
                id="wholesaler-paid"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={wholesalerPaid}
                onChange={(e) => setWholesalerPaid(e.target.value)}
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="wholesaler-note">Faahfaahin / Alaabta</label>
              <input
                id="wholesaler-note"
                type="text"
                placeholder="Tusaale: Bariis, sonkor, saliid"
                value={wholesalerNote}
                onChange={(e) => setWholesalerNote(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="primary-btn">
            + Diwaangeli daynta jumlada
          </button>
        </form>

        <div className="debts-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tukaanka jumlada</th>
                <th>Lambarka</th>
                <th>Faahfaahin</th>
                <th>Wadarta</th>
                <th>La bixiyey</th>
                <th>Harsan</th>
                <th>Bixi</th>
                <th>Tir</th>
              </tr>
            </thead>
            <tbody>
              {supplierDebts.map((sd) => {
                const remaining = Number(sd.remaining) || 0;
                const isCleared = remaining <= 0;
                return (
                  <tr key={sd.id}>
                    <td>
                      <strong>{sd.wholesaler || "Tukaan jumlo"}</strong>
                    </td>
                    <td>{sd.phone || "—"}</td>
                    <td>{sd.note || "—"}</td>
                    <td>{money(sd.total)}</td>
                    <td>{money(sd.paid)}</td>
                    <td>
                      <strong>{money(remaining)}</strong>
                    </td>
                    <td>
                      {isCleared ? (
                        <span className="debt-status-badge">Dhammaatay</span>
                      ) : (
                        <form
                          className="debt-pay-form"
                          onSubmit={(e) => handleSupplierPaySubmit(e, sd)}
                        >
                          <input
                            type="number"
                            min="0.01"
                            max={remaining}
                            step="0.01"
                            className="debt-pay-input"
                            value={supplierPayInputs[sd.id] ?? ""}
                            onChange={(e) =>
                              setSupplierPayInputs((prev) => ({
                                ...prev,
                                [sd.id]: e.target.value,
                              }))
                            }
                            required
                          />
                          <button type="submit" className="secondary-mini-btn">
                            Bixi
                          </button>
                        </form>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="secondary-mini-btn"
                        onClick={() =>
                          onDeleteSupplierDebt && onDeleteSupplierDebt(sd.id)
                        }
                      >
                        Tir
                      </button>
                    </td>
                  </tr>
                );
              })}

              {supplierDebts.length === 0 && (
                <tr>
                  <td colSpan="8" className="table-empty">
                    Weli dayn laga soo qaatay tukaan jumlo ah lama diiwaangelin.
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
