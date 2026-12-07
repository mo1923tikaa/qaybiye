import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./DebtsPage.css";

function buildWhatsAppUrl(phone, messageText) {
  const digits = String(phone || "").replace(/\D/g, "");
  const normalized = digits.startsWith("252")
    ? digits
    : digits
    ? `252${digits.replace(/^0+/, "")}`
    : "";
  const encoded = encodeURIComponent(messageText || "Asc,");
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export default function DebtsPage({
  date,
  mode = "debt_only",
  section = "receivable", // "receivable" (Daynta aad leedahay) | "payable" (Daynta lagugu leeyahay)
  debts = [],
  supplierDebts = [],
  onAddDebt,
  onPayDebt,
  onAddSupplierDebt,
  onPaySupplierDebt,
  onDeleteSupplierDebt,
}) {
  const [search, setSearch] = useState("");
  const [payInputs, setPayInputs] = useState({});

  // Add customer debt form state
  const [showAddCustomerForm, setShowAddCustomerForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [debtAmountInput, setDebtAmountInput] = useState("");
  const [paymentStatusChoice, setPaymentStatusChoice] = useState("none"); // "none" | "partial"
  const [partialPaidInput, setPartialPaidInput] = useState("");
  const [itemsTakenInput, setItemsTakenInput] = useState("");
  const [customerFormError, setCustomerFormError] = useState("");

  // Supplier / wholesaler debt state ("Daynta lagugu leeyahay")
  const [wholesalerName, setWholesalerName] = useState("");
  const [wholesalerPhone, setWholesalerPhone] = useState("");
  const [wholesalerTotal, setWholesalerTotal] = useState("");
  const [wholesalerPaid, setWholesalerPaid] = useState("");
  const [wholesalerNote, setWholesalerNote] = useState("");
  const [supplierFormError, setSupplierFormError] = useState("");
  const [supplierPayInputs, setSupplierPayInputs] = useState({});

  const showReceivable = mode === "full" || section === "receivable";
  const showPayable = mode === "full" || section === "payable";

  const filteredDebts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return debts;
    return debts.filter(
      (d) =>
        (d.customer || "").toLowerCase().includes(q) ||
        (d.phone || "").toLowerCase().includes(q) ||
        (d.itemsSummary || "").toLowerCase().includes(q)
    );
  }, [debts, search]);

  const totals = useMemo(() => {
    const totalDebt = debts.reduce((sum, d) => sum + (Number(d.total) || 0), 0);
    const totalPaid = debts.reduce((sum, d) => sum + (Number(d.paid) || 0), 0);
    const totalRemaining = debts.reduce((sum, d) => sum + (Number(d.remaining) || 0), 0);
    return { totalDebt, totalPaid, totalRemaining };
  }, [debts]);

  const supplierTotals = useMemo(() => {
    const totalOwed = supplierDebts.reduce((sum, sd) => sum + (Number(sd.total) || 0), 0);
    const paidOwed = supplierDebts.reduce((sum, sd) => sum + (Number(sd.paid) || 0), 0);
    const remainingOwed = supplierDebts.reduce((sum, sd) => sum + (Number(sd.remaining) || 0), 0);
    return { totalOwed, paidOwed, remainingOwed };
  }, [supplierDebts]);

  const handleCreateCustomerDebt = (e) => {
    e.preventDefault();
    const totalVal = Number(debtAmountInput);
    const partialVal = Number(partialPaidInput);

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !itemsTakenInput.trim() ||
      Number.isNaN(totalVal) ||
      totalVal <= 0
    ) {
      setCustomerFormError("Fadlan gali lacagta saxda ah");
      return;
    }

    if (paymentStatusChoice === "partial") {
      if (Number.isNaN(partialVal) || partialVal <= 0 || partialVal >= totalVal) {
        setCustomerFormError("Fadlan gali lacagta saxda ah");
        return;
      }
    }

    const paidVal = paymentStatusChoice === "partial" ? partialVal : 0;

    setCustomerFormError("");
    if (onAddDebt) {
      onAddDebt({
        date,
        customer: customerName.trim(),
        phone: customerPhone.trim(),
        itemsSummary: itemsTakenInput.trim(),
        total: totalVal,
        paid: paidVal,
      });
    }

    setCustomerName("");
    setCustomerPhone("");
    setDebtAmountInput("");
    setPaymentStatusChoice("none");
    setPartialPaidInput("");
    setItemsTakenInput("");
    setShowAddCustomerForm(false);
  };

  const handlePaySubmit = (e, debt) => {
    e.preventDefault();
    const raw = Number(payInputs[debt.id]);
    const remaining = Number(debt.remaining) || 0;
    if (Number.isNaN(raw) || raw <= 0 || raw > remaining || remaining <= 0) {
      setCustomerFormError("Fadlan gali lacagta saxda ah");
      return;
    }
    setCustomerFormError("");
    onPayDebt(debt.id, raw);
    setPayInputs((prev) => ({ ...prev, [debt.id]: "" }));
  };

  const handleSupplierDebtSubmit = (e) => {
    e.preventDefault();
    const totalVal = Number(wholesalerTotal);
    const paidVal = wholesalerPaid === "" ? 0 : Number(wholesalerPaid);

    if (
      !wholesalerName.trim() ||
      !wholesalerPhone.trim() ||
      !wholesalerNote.trim() ||
      Number.isNaN(totalVal) ||
      totalVal <= 0 ||
      Number.isNaN(paidVal) ||
      paidVal < 0 ||
      paidVal >= totalVal
    ) {
      setSupplierFormError("Fadlan gali lacagta saxda ah");
      return;
    }

    setSupplierFormError("");
    if (onAddSupplierDebt) {
      onAddSupplierDebt({
        date,
        wholesaler: wholesalerName.trim(),
        phone: wholesalerPhone.trim(),
        total: totalVal,
        paid: paidVal,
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
    if (Number.isNaN(raw) || raw <= 0 || raw > remaining || remaining <= 0 || !onPaySupplierDebt) {
      setSupplierFormError("Fadlan gali lacagta saxda ah");
      return;
    }
    setSupplierFormError("");
    onPaySupplierDebt(sd.id, raw);
    setSupplierPayInputs((prev) => ({ ...prev, [sd.id]: "" }));
  };

  return (
    <div className="debts-page">
      <PageHeader
        title={
          mode === "debt_only" && section === "payable"
            ? "Daynta lagugu leeyahay"
            : "Daynta aad leedahay"
        }
        subtitle={
          mode === "debt_only" && section === "payable"
            ? "Daynta uu kugu leeyahay tukaanka jumlada ama qofka aad alaabta ka soo qaadatid."
            : "Daynta aad ku leedahay macaamiisha iyo xasuusinta WhatsApp."
        }
        date={date}
      />

      {showReceivable && (
        <>
          <div className="debts-top-actions">
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setCustomerFormError("");
                setShowAddCustomerForm((prev) => !prev);
              }}
            >
              {showAddCustomerForm ? "✕ Xir formka" : "+ Ku dar macmiil"}
            </button>
          </div>

          {customerFormError && (
            <div className="debt-warning-box" role="alert">
              <div className="debt-warning-content">
                <span className="debt-warning-icon" aria-hidden="true">⚠️</span>
                <div>
                  <div className="debt-warning-title">Digniin</div>
                  <div className="debt-warning-text">{customerFormError}</div>
                </div>
              </div>
              <button
                type="button"
                className="debt-warning-close"
                aria-label="Xir digniinta"
                onClick={() => setCustomerFormError("")}
              >
                ✕
              </button>
            </div>
          )}

          {showAddCustomerForm && (
            <section className="content-panel">
              <h3>Diiwaangeli macmiil cusub</h3>
              <form className="supplier-debt-form" onSubmit={handleCreateCustomerDebt}>
                <div className="supplier-debt-grid">
                  <div className="checkout-field">
                    <label>Magaca macmiilka</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (customerFormError) setCustomerFormError("");
                      }}
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label>Lambarka macmiilka</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (customerFormError) setCustomerFormError("");
                      }}
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label>Lacagta daynta ($)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={debtAmountInput}
                      onChange={(e) => {
                        setDebtAmountInput(e.target.value);
                        if (customerFormError) setCustomerFormError("");
                      }}
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label>Xaaladda bixinta</label>
                    <select
                      value={paymentStatusChoice}
                      onChange={(e) => {
                        setPaymentStatusChoice(e.target.value);
                        setPartialPaidInput("");
                        if (customerFormError) setCustomerFormError("");
                      }}
                    >
                      <option value="none">Waxba ma bixin</option>
                      <option value="partial">Qayb ayuu bixiyay</option>
                    </select>
                  </div>

                  {paymentStatusChoice === "partial" && (
                    <div className="checkout-field">
                      <label>Lacagta uu bixiyay ($)</label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={partialPaidInput}
                        onChange={(e) => {
                          setPartialPaidInput(e.target.value);
                          if (customerFormError) setCustomerFormError("");
                        }}
                        required
                      />
                    </div>
                  )}

                  <div className="checkout-field">
                    <label>Alaabta uu qaatay</label>
                    <input
                      type="text"
                      value={itemsTakenInput}
                      onChange={(e) => {
                        setItemsTakenInput(e.target.value);
                        if (customerFormError) setCustomerFormError("");
                      }}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="primary-btn">
                  Kaydi macmiilka
                </button>
              </form>
            </section>
          )}

          {debts.length > 0 && (
            <>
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
                  <h3>Daynta aad ku leedahay macaamiisha ({filteredDebts.length})</h3>
                  <input
                    type="text"
                    className="debt-filter-input"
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
                        <th>Alaabta uu qaatay</th>
                        <th>Wadarta</th>
                        <th>La bixiyey</th>
                        <th>Harsan</th>
                        <th>WhatsApp</th>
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
                            <td>{debt.itemsSummary || "—"}</td>
                            <td>{money(debt.total)}</td>
                            <td>{money(debt.paid)}</td>
                            <td>
                              <strong>{money(remaining)}</strong>
                            </td>
                            <td>
                              <div className="action-row">
                                <a
                                  className="wa-mini-btn"
                                  href={buildWhatsAppUrl(debt.phone, "Asc,")}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  U dir WhatsApp
                                </a>
                                <a
                                  className="secondary-mini-btn"
                                  href={buildWhatsAppUrl(
                                    debt.phone,
                                    `Asc, ${debt.customer || "Macmiil"}, waxaa kugu harsan dayn dhan ${money(remaining)}.`
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Xasuusi
                                </a>
                              </div>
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
                                    value={payInputs[debt.id] ?? ""}
                                    onChange={(e) => {
                                      setPayInputs((prev) => ({
                                        ...prev,
                                        [debt.id]: e.target.value,
                                      }));
                                      if (customerFormError) setCustomerFormError("");
                                    }}
                                    required
                                  />
                                  <button type="submit" className="secondary-mini-btn">
                                    Bixi
                                  </button>
                                </form>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {showPayable && (
        <section className="content-panel supplier-debts-section">
          <div className="panel-heading">
            <h3>Daynta lagugu leeyahay • Harsan: {money(supplierTotals.remainingOwed)}</h3>
          </div>

          {supplierFormError && (
            <div className="debt-warning-box" role="alert">
              <div className="debt-warning-content">
                <span className="debt-warning-icon" aria-hidden="true">⚠️</span>
                <div>
                  <div className="debt-warning-title">Digniin</div>
                  <div className="debt-warning-text">{supplierFormError}</div>
                </div>
              </div>
              <button
                type="button"
                className="debt-warning-close"
                aria-label="Xir digniinta"
                onClick={() => setSupplierFormError("")}
              >
                ✕
              </button>
            </div>
          )}

          <form className="supplier-debt-form" onSubmit={handleSupplierDebtSubmit}>
            <div className="supplier-debt-grid">
              <div className="checkout-field">
                <label>Magaca tukaanka jumlada</label>
                <input
                  type="text"
                  value={wholesalerName}
                  onChange={(e) => {
                    setWholesalerName(e.target.value);
                    if (supplierFormError) setSupplierFormError("");
                  }}
                  required
                />
              </div>

              <div className="checkout-field">
                <label>Lambarka jumlada</label>
                <input
                  type="tel"
                  value={wholesalerPhone}
                  onChange={(e) => {
                    setWholesalerPhone(e.target.value);
                    if (supplierFormError) setSupplierFormError("");
                  }}
                  required
                />
              </div>

              <div className="checkout-field">
                <label>Wadarta daynta ($)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={wholesalerTotal}
                  onChange={(e) => {
                    setWholesalerTotal(e.target.value);
                    if (supplierFormError) setSupplierFormError("");
                  }}
                  required
                />
              </div>

              <div className="checkout-field">
                <label>Lacagta la bixiyey ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={wholesalerPaid}
                  onChange={(e) => {
                    setWholesalerPaid(e.target.value);
                    if (supplierFormError) setSupplierFormError("");
                  }}
                />
              </div>

              <div className="checkout-field">
                <label>Faahfaahin / Alaabta</label>
                <input
                  type="text"
                  value={wholesalerNote}
                  onChange={(e) => {
                    setWholesalerNote(e.target.value);
                    if (supplierFormError) setSupplierFormError("");
                  }}
                  required
                />
              </div>
            </div>

            <button type="submit" className="primary-btn">
              + Diwaangeli daynta lagugu leeyahay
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
                              onChange={(e) => {
                                setSupplierPayInputs((prev) => ({
                                  ...prev,
                                  [sd.id]: e.target.value,
                                }));
                                if (supplierFormError) setSupplierFormError("");
                              }}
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
                          onClick={() => onDeleteSupplierDebt && onDeleteSupplierDebt(sd.id)}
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
                      Weli dayn lagugu leeyahay lama diiwaangelin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
