import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./SalesPage.css";

const CATEGORY_FILTERS = [
  { id: "ALL", label: "DHAMMAAN" },
  { id: "DHARKA", label: "CLOTHING (SHAATI, FANANAD, SURWAAL, KABO)" },
  { id: "PHARMACY", label: "PHARMACY" },
  { id: "MAKHAAYAD", label: "MAKHAAYAD" },
  { id: "TUKAAN CUNTADA", label: "TUKAAN CUNTADA" },
  { id: "ELECTRONICS", label: "ELECTRONICS" },
  { id: "ACCESSORIES", label: "ACCESSORIES" },
];

function matchCategory(product, selectedCat) {
  if (!selectedCat || selectedCat === "ALL") return true;
  const rawCat = String(product.category || "").toUpperCase();
  const rawName = String(product.name || "").toLowerCase();

  if (selectedCat === "DHARKA") {
    return (
      rawCat.includes("DHAR") ||
      rawCat.includes("CLOTH") ||
      /shaati|fananad|surwaal|kabo|shirt|blouse|shoe/.test(rawName)
    );
  }
  if (selectedCat === "PHARMACY") {
    return rawCat.includes("PHARM") || /dawo|pill|med|capsule|syrup/.test(rawName);
  }
  if (selectedCat === "MAKHAAYAD") {
    return rawCat.includes("MAKH") || /shaah|qaxwo|cunto|bariis|baasto/.test(rawName);
  }
  if (selectedCat === "TUKAAN CUNTADA") {
    return rawCat.includes("CUN") || rawCat.includes("DUKAAN") || /saliid|sonkor|bur|caano|cunto/.test(rawName);
  }
  if (selectedCat === "ELECTRONICS") {
    return rawCat.includes("ELEC") || /phone|mobile|tv|laptop|charger/.test(rawName);
  }
  if (selectedCat === "ACCESSORIES") {
    return rawCat.includes("ACC") || /watch|bag|belt|cap|glasses/.test(rawName);
  }
  return rawCat.includes(selectedCat);
}

export default function SalesPage({
  date,
  products = [],
  onCompleteSale,
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [formError, setFormError] = useState("");
  const [discountOpenId, setDiscountOpenId] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = matchCategory(p, selectedCategory);
      if (!matchesCat) return false;
      if (!q) return true;
      return (p.name || "").toLowerCase().includes(q);
    });
  }, [products, search, selectedCategory]);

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
    <div className="sales-page sales-v4">
      <PageHeader
        title="Iibi alaab"
        subtitle="Dooro nooca alaabta oo guji si aad ugu darto biilka macmiilka."
        date={date}
      />

      <div className="sales-v4-search-bar">
        <input
          type="text"
          className="sales-search-input"
          aria-label="Raadi alaab"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="sales-v4-shell">
        <aside className="sales-v4-categories" aria-label="Noocyada alaabta">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`sales-v4-cat-btn ${selectedCategory === cat.id ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </aside>

        <section className="sales-v4-catalog">
          <div className="sales-v4-grid">
            {filteredProducts.map((product) => {
              const stock = Number(product.stock) || 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  className="sales-v4-card"
                  disabled={stock <= 0}
                  onClick={() => addToCart(product)}
                >
                  <div className="sales-v4-thumb">
                    {product.image ? (
                      <img src={product.image} alt={product.name} />
                    ) : (
                      <span>{String(product.name || "A").trim().slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <strong className="sales-v4-name">{product.name}</strong>
                  <span className="sales-v4-price-pill">{money(product.price)}</span>
                  <small className="sales-v4-stock-text">Kayd: {stock}</small>
                </button>
              );
            })}

            {filteredProducts.length === 0 && (
              <p className="sales-empty-msg">Alaab lama helin.</p>
            )}
          </div>
        </section>

        <form className="sales-v4-receipt" onSubmit={handleCheckout}>
          <div className="sales-v4-receipt-banner">
            <span>Receipt</span>
            <span className="cart-count-pill">{totalItemsCount} shay</span>
          </div>

          <div className="sales-v4-receipt-body">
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
                        x {item.qty} — {money(item.price * item.qty)}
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
                <span>Total:</span>
                <span>{money(totalAmount)}</span>
              </div>
            </div>

            <div className="checkout-actions">
              <button
                type="submit"
                className="primary-btn"
                disabled={cart.length === 0}
              >
                PAY
              </button>
              <button
                type="button"
                className="clear-cart-btn"
                onClick={clearCart}
              >
                Nadiifi
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
