import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./SalesPage.css";

export default function SalesPage({
  date,
  products = [],
  onCompleteSale,
}) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [formError, setFormError] = useState("");
  const [discountOpenId, setDiscountOpenId] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      (p.name || "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const addToCart = (product) => {
    const stock = Number(product.stock) || 0;
    if (stock <= 0) return;

    setFormError("");
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty >= stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          cost: Number(product.cost) || 0,
          stock,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (id, delta) => {
    setFormError("");
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.stock) return item;
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const updateItemPrice = (id, newPrice) => {
    const parsed = Math.max(0, Number(newPrice) || 0);
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, price: parsed } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setAmountPaid("");
    setFormError("");
    setDiscountOpenId(null);
  };

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const totalCost = useMemo(
    () => cart.reduce((sum, item) => sum + item.cost * item.qty, 0),
    [cart]
  );

  const paidNumber =
    amountPaid === "" ? 0 : Math.max(0, Number(amountPaid) || 0);
  const debtAmount = Math.max(0, totalAmount - paidNumber);
  const changeAmount = Math.max(0, paidNumber - totalAmount);
  const isDebtSale = totalAmount > 0 && debtAmount > 0;

  const handleCheckout = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();

    if (isDebtSale && (!trimmedName || !trimmedPhone)) {
      setFormError("Fadlan gali magaca iyo numberka macamilka");
      return;
    }

    setFormError("");
    onCompleteSale({
      date,
      customerName: trimmedName || "Macmiil caadi ah",
      customerPhone: trimmedPhone,
      items: cart,
      total: totalAmount,
      cost: totalCost,
      paid: paidNumber,
      remaining: debtAmount,
    });

    clearCart();
  };

  return (
    <div className="sales-page">
      <PageHeader
        title="Iibi alaab"
        subtitle="Guji alaabta si aad ugu darto biilka macmiilka."
        date={date}
      />

      <div className="sales-layout">
        <section className="sales-catalog-panel">
          <div className="sales-top-bar">
            <h3>Alaabta ({filteredProducts.length})</h3>
            <input
              type="text"
              className="sales-search-input"
              aria-label="Raadi alaab"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sales-products-grid">
            {filteredProducts.map((product) => {
              const stock = Number(product.stock) || 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  className="sale-product-card"
                  disabled={stock <= 0}
                  onClick={() => addToCart(product)}
                >
                  <span className="sale-product-name">{product.name}</span>
                  <span className="sale-product-meta">
                    <span className="sale-product-price">
                      {money(product.price)}
                    </span>
                    <span className="sale-product-stock">Kayd: {stock}</span>
                  </span>
                </button>
              );
            })}

            {filteredProducts.length === 0 && (
              <p className="sales-empty-msg">Alaab lama helin.</p>
            )}
          </div>
        </section>

        <form className="sales-cart-panel" onSubmit={handleCheckout}>
          <div className="cart-header-row">
            <h3>Biilka hadda</h3>
            <span className="cart-count-pill">{totalItemsCount} shay</span>
          </div>

          {cart.length === 0 ? (
            <div className="cart-empty-box">
              <span>🧾</span>
              <p>Biilku wuu madhan yahay. Guji alaab si aad u iibiso.</p>
            </div>
          ) : (
            <div className="cart-items-list">
              {cart.map((item) => (
                <div key={item.id} className="cart-item-row">
                  <div className="cart-item-info">
                    <strong>{item.name}</strong>
                    <small>
                      {money(item.price)} × {item.qty} ={" "}
                      {money(item.price * item.qty)}
                    </small>
                    <button
                      type="button"
                      className="discount-trigger-btn"
                      onClick={() =>
                        setDiscountOpenId((prev) => (prev === item.id ? null : item.id))
                      }
                    >
                      Qiima dhimis u samee
                    </button>
                    {discountOpenId === item.id && (
                      <div className="discount-edit-row">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="discount-price-input"
                          value={item.price}
                          onChange={(e) => updateItemPrice(item.id, e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  <div className="qty-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQty(item.id, -1)}
                    >
                      −
                    </button>
                    <span className="qty-value">{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQty(item.id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="checkout-fields">
            <div className="checkout-field">
              <label htmlFor="sale-customer">
                Magaca macmiilka {isDebtSale ? "(Qasab - Dayn)" : ""}
              </label>
              <input
                id="sale-customer"
                type="text"
                placeholder={isDebtSale ? "Geli magaca macmiilka..." : ""}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (formError) setFormError("");
                }}
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="sale-phone">
                Lambarka macmiilka {isDebtSale ? "(Qasab - Dayn)" : ""}
              </label>
              <input
                id="sale-phone"
                type="tel"
                placeholder={isDebtSale ? "Geli lambarka macmiilka..." : ""}
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  if (formError) setFormError("");
                }}
              />
            </div>

            <div className="checkout-field">
              <label htmlFor="sale-paid">Lacagta la bixiyey ($)</label>
              <input
                id="sale-paid"
                type="number"
                min="0"
                step="0.01"
                placeholder={totalAmount > 0 ? totalAmount.toFixed(2) : "0.00"}
                value={amountPaid}
                onChange={(e) => {
                  setAmountPaid(e.target.value);
                  if (formError) setFormError("");
                }}
              />
            </div>
          </div>

          {formError && (
            <div className="debt-warning-box" role="alert">
              <div className="debt-warning-content">
                <span className="debt-warning-icon" aria-hidden="true">⚠️</span>
                <div>
                  <div className="debt-warning-title">Digniin dayn</div>
                  <div className="debt-warning-text">{formError}</div>
                </div>
              </div>
              <button
                type="button"
                className="debt-warning-close"
                aria-label="Xir digniinta"
                onClick={() => setFormError("")}
              >
                ✕
              </button>
            </div>
          )}

          <div className="cart-summary-box">
            {debtAmount > 0 && (
              <div className="cart-summary-row">
                <span>Dayn haraysa:</span>
                <strong>{money(debtAmount)}</strong>
              </div>
            )}
            {changeAmount > 0 && (
              <div className="cart-summary-row">
                <span>Ka celin (Change):</span>
                <strong>{money(changeAmount)}</strong>
              </div>
            )}
            <div className="cart-summary-row total">
              <span>Wadarta:</span>
              <span>{money(totalAmount)}</span>
            </div>
          </div>

          <div className="checkout-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={cart.length === 0}
            >
              ✓ Dhammee iibka
            </button>
            <button
              type="button"
              className="clear-cart-btn"
              onClick={clearCart}
            >
              Nadiifi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
