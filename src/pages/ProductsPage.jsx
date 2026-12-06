import React, { useEffect, useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./ProductsPage.css";

const CATEGORY_PRESETS = {
  Dharka: ["Shaati", "Fanaanad", "Surwaal", "Kabo", "Cabaayad / Go'"],
  Farmashiyo: ["Kiniini", "Sharoobo", "Cirbad / Kareem", "Qalab caafimaad"],
  Makhaayad: ["Cunto karis", "Cabitaan", "Quraac / Shaah", "Macmacaan"],
  Dukaan: ["Raashin", "Cabitaan", "Nadaafad", "Waxyaabo kale"],
  Supermarket: ["Raashin & Cunto", "Cabitaan", "Nadaafad", "Dharka & Qalab"],
  Elektaroonig: ["Telefoon & Tablet", "Charger & Cable", "Audio & Accessories", "Qalab kale"],
  Jumlo: ["Karton / Kiish", "Raashin jumlo", "Alaab isku jira"],
};

function getSubCategories(shopCategory) {
  const clean = (shopCategory || "").trim();
  if (CATEGORY_PRESETS[clean]) return CATEGORY_PRESETS[clean];
  const matchedKey = Object.keys(CATEGORY_PRESETS).find((k) =>
    clean.toLowerCase().includes(k.toLowerCase())
  );
  if (matchedKey) return CATEGORY_PRESETS[matchedKey];
  return ["Nooca guud", "Kayd degdeg ah", "Alaab gaar ah"];
}

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if ((ch === "," || ch === ";") && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function compressImageToDataUrl(file, maxSize = 260, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) {
        resolve("");
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSize) * scale));
        const h = Math.max(1, Math.round((img.height || maxSize) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function isExpiredOrSoon(expiryDateStr, currentDateStr) {
  if (!expiryDateStr) return { expired: false, soon: false };
  const exp = new Date(String(expiryDateStr).slice(0, 10) + "T00:00:00");
  const ref = new Date(
    (currentDateStr || new Date().toISOString().slice(0, 10)).slice(0, 10) + "T00:00:00"
  );
  if (Number.isNaN(exp.getTime()) || Number.isNaN(ref.getTime())) {
    return { expired: false, soon: false };
  }
  const diffDays = Math.floor((exp - ref) / (1000 * 60 * 60 * 24));
  return {
    expired: diffDays < 0,
    soon: diffDays >= 0 && diffDays <= 14,
  };
}

export default function ProductsPage({
  date,
  shopCategory = "",
  products = [],
  addProduct,
  updateProduct,
  deleteProduct,
}) {
  const subCategories = useMemo(() => getSubCategories(shopCategory), [shopCategory]);

  const [name, setName] = useState("");
  const [subType, setSubType] = useState(() => subCategories[0] || "Nooca guud");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [image, setImage] = useState("");

  const [filterText, setFilterText] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [importStatus, setImportStatus] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    subType: "",
    cost: "",
    price: "",
    stock: "",
    expiryDate: "",
    image: "",
  });

  useEffect(() => {
    if (!subCategories.includes(subType)) {
      setSubType(subCategories[0] || "Nooca guud");
    }
    setTypeFilter("all");
  }, [subCategories]);

  const handleImageFile = async (e, onLoaded) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file);
    onLoaded(compressed);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProduct({
      name: name.trim(),
      subType: subType || subCategories[0] || "Nooca guud",
      cost: Number(cost) || 0,
      price: Number(price) || 0,
      stock: Math.max(0, Number(stock) || 0),
      expiryDate: expiryDate || "",
      image,
    });

    setName("");
    setCost("");
    setPrice("");
    setStock("");
    setExpiryDate("");
    setImage("");
  };

  const handleCsvImport = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        setImportStatus("Faylku wuu madhan yahay.");
        return;
      }

      const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
      const hasHeader =
        firstCols.includes("name") ||
        firstCols.includes("alaab") ||
        firstCols.includes("price") ||
        firstCols.includes("stock");

      const dataLines = hasHeader ? lines.slice(1) : lines;
      const parsedItems = [];

      dataLines.forEach((line) => {
        const cols = parseCsvLine(line);
        const prodName = cols[0] || "";
        if (!prodName) return;

        const hasCostCol = cols.length >= 4;
        const costVal = hasCostCol ? Number(cols[1]) || 0 : 0;
        const priceVal = hasCostCol ? Number(cols[2]) || 0 : Number(cols[1]) || 0;
        const stockVal = hasCostCol
          ? Math.max(0, Number(cols[3]) || 0)
          : Math.max(0, Number(cols[2]) || 0);
        const typeVal = cols[4] || subType || subCategories[0] || "Nooca guud";
        const expVal = cols[5] || "";

        parsedItems.push({
          name: prodName,
          subType: typeVal,
          cost: costVal,
          price: priceVal,
          stock: stockVal,
          expiryDate: expVal,
          image: "",
        });
      });

      if (parsedItems.length === 0) {
        setImportStatus("Wax alaab ah lagama helin faylka CSV/Excel.");
        return;
      }

      addProduct(parsedItems);
      setImportStatus(`Waxaa la soo raray ${parsedItems.length} alaab.`);
      e.target.value = "";
    };

    reader.readAsText(file);
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setEditForm({
      name: product.name,
      subType: product.subType || subCategories[0] || "Nooca guud",
      cost: String(product.cost ?? ""),
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      expiryDate: product.expiryDate || "",
      image: product.image || "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = (id) => {
    if (!editForm.name.trim()) return;
    updateProduct(id, {
      name: editForm.name.trim(),
      subType: editForm.subType || subCategories[0] || "Nooca guud",
      cost: Number(editForm.cost) || 0,
      price: Number(editForm.price) || 0,
      stock: Math.max(0, Number(editForm.stock) || 0),
      expiryDate: editForm.expiryDate || "",
      image: editForm.image || "",
    });
    setEditingId(null);
  };

  const lowStockItems = useMemo(() => {
    return products.filter((p) => (Number(p.stock) || 0) <= 5);
  }, [products]);

  const expiringItems = useMemo(() => {
    return products.filter((p) => {
      const expStatus = isExpiredOrSoon(p.expiryDate, date);
      return expStatus.expired || expStatus.soon;
    });
  }, [products, date]);

  const warningItems = useMemo(() => {
    const map = new Map();
    [...lowStockItems, ...expiringItems].forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  }, [lowStockItems, expiringItems]);

  const totalInventoryValue = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + (Number(p.cost) || 0) * (Number(p.stock) || 0),
        0
      ),
    [products]
  );

  const totalUnits = useMemo(
    () => products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return products.filter((p) => {
      const matchesName =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.subType || "").toLowerCase().includes(q);
      if (!matchesName) return false;

      if (typeFilter !== "all" && (p.subType || "") !== typeFilter) {
        return false;
      }

      if (stockFilter === "low") {
        return (Number(p.stock) || 0) <= 5;
      }
      if (stockFilter === "expiring") {
        const expStatus = isExpiredOrSoon(p.expiryDate, date);
        return expStatus.expired || expStatus.soon;
      }
      return true;
    });
  }, [products, filterText, stockFilter, typeFilter, date]);

  return (
    <>
      <PageHeader
        title="Alaabta & Kaydka"
        subtitle="Diiwaangeli qiimaha soo gadashada, qiimaha iibka, sawirka, taariikhda dhicidda, iyo tirada kaydka."
        date={date}
      />

      <section className="content-panel top-filters-panel">
        <div className="panel-heading">
          <h3>Kala soocidda alaabta {shopCategory ? `(${shopCategory})` : ""}</h3>
          <input
            type="text"
            className="product-search-input"
            placeholder="Raadi magac ama nooc..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>

        <div className="pro-filter-v3">
          <div className="kpi-filter-grid">
            <button
              type="button"
              className={`kpi-filter-card ${stockFilter === "all" ? "selected" : ""}`}
              onClick={() => setStockFilter("all")}
            >
              <span className="kpi-filter-count">{products.length}</span>
              <span className="kpi-filter-title">Alaabta guud</span>
            </button>

            <button
              type="button"
              className="kpi-filter-card kpi-static-card"
              onClick={() => setStockFilter("all")}
            >
              <span className="kpi-filter-count">{money(totalInventoryValue)}</span>
              <span className="kpi-filter-title">Qiimaha alaabta guud</span>
            </button>

            <button
              type="button"
              className={`kpi-filter-card ${stockFilter === "low" ? "selected" : ""}`}
              onClick={() => setStockFilter("low")}
            >
              <span className="kpi-filter-count">{lowStockItems.length}</span>
              <span className="kpi-filter-title">Alaabta yaraanaysa</span>
            </button>

            <button
              type="button"
              className={`kpi-filter-card ${stockFilter === "expiring" ? "selected" : ""}`}
              onClick={() => setStockFilter("expiring")}
            >
              <span className="kpi-filter-count">{expiringItems.length}</span>
              <span className="kpi-filter-title">Alaabta dhacaysa</span>
            </button>
          </div>

          <div className="pill-scroll-row">
            <button
              type="button"
              className={`cat-pill ${typeFilter === "all" ? "active" : ""}`}
              onClick={() => setTypeFilter("all")}
            >
              Dhammaan
            </button>
            {subCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                className={`cat-pill ${typeFilter === sub ? "active" : ""}`}
                onClick={() => setTypeFilter(sub)}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Liiska alaabta ({filteredProducts.length})</h3>
          <small>
            Wadarta kaydka: <strong>{totalUnits} xabo</strong> • Qiimaha alaabta guud:{" "}
            <strong>{money(totalInventoryValue)}</strong>
          </small>
        </div>

        <div className="products-showcase-grid">
          {filteredProducts.map((p) => {
            const isEditing = editingId === p.id;
            const costVal = Number(p.cost) || 0;
            const priceVal = Number(p.price) || 0;
            const stockVal = Number(p.stock) || 0;
            const unitProfit = priceVal - costVal;
            const expStatus = isExpiredOrSoon(p.expiryDate, date);

            return (
              <div key={p.id} className="product-showcase-card">
                <div className="product-showcase-media">
                  {isEditing ? (
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageFile(e, (url) =>
                          setEditForm({ ...editForm, image: url })
                        )
                      }
                    />
                  ) : p.image ? (
                    <img
                      src={p.image}
                      alt={p.name}
                      className="product-card-img"
                    />
                  ) : (
                    <div className="product-card-placeholder">📦</div>
                  )}
                </div>

                <div className="product-showcase-body">
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        className="inline-input"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                      />
                      <select
                        className="inline-input"
                        value={editForm.subType}
                        onChange={(e) =>
                          setEditForm({ ...editForm, subType: e.target.value })
                        }
                      >
                        {subCategories.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>
                      <div className="edit-mini-grid">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Soo gadasho"
                          className="inline-input"
                          value={editForm.cost}
                          onChange={(e) =>
                            setEditForm({ ...editForm, cost: e.target.value })
                          }
                        />
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Iibka"
                          className="inline-input"
                          value={editForm.price}
                          onChange={(e) =>
                            setEditForm({ ...editForm, price: e.target.value })
                          }
                        />
                        <input
                          type="number"
                          step="1"
                          placeholder="Kaydka"
                          className="inline-input"
                          value={editForm.stock}
                          onChange={(e) =>
                            setEditForm({ ...editForm, stock: e.target.value })
                          }
                        />
                        <input
                          type="date"
                          className="inline-input"
                          value={editForm.expiryDate}
                          onChange={(e) =>
                            setEditForm({ ...editForm, expiryDate: e.target.value })
                          }
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="product-card-top">
                        <strong>{p.name}</strong>
                        <span className="product-type-tag">
                          {p.subType || "Nooca guud"}
                        </span>
                      </div>

                      <div className="product-card-prices">
                        <span>Iibka: <strong>{money(priceVal)}</strong></span>
                        <span>Soo gadasho: {money(costVal)}</span>
                        <span className={unitProfit >= 0 ? "profit-positive" : "profit-negative"}>
                          Faa'iido: {money(unitProfit)}
                        </span>
                      </div>

                      <div className="product-card-meta">
                        <span className={`stock-badge ${stockVal <= 5 ? "low-stock" : ""}`}>
                          Kayd: {stockVal} xabo
                        </span>
                        {p.expiryDate && (
                          <span
                            className={`expiry-badge ${
                              expStatus.expired ? "expired" : expStatus.soon ? "soon" : ""
                            }`}
                          >
                            Dhacaya: {p.expiryDate}
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  <div className="action-row">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="secondary-mini-btn"
                          onClick={() => saveEdit(p.id)}
                        >
                          Kaydi
                        </button>
                        <button
                          type="button"
                          className="secondary-mini-btn"
                          onClick={cancelEdit}
                        >
                          Jooji
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="secondary-mini-btn"
                          onClick={() => startEdit(p)}
                        >
                          Wax ka beddel
                        </button>
                        <button
                          type="button"
                          className="secondary-mini-btn"
                          onClick={() => deleteProduct(p.id)}
                        >
                          Tirtir
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredProducts.length === 0 && (
            <p className="table-empty">
              Weli alaab lama diiwaangelin ama lama helin.
            </p>
          )}
        </div>
      </section>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Ku dar alaab cusub</h3>
        </div>

        <form className="product-form" onSubmit={handleCreate}>
          <div className="product-field">
            <label>Magaca alaabta</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="product-field">
            <label>Nooca alaabta</label>
            <select
              value={subType}
              onChange={(e) => setSubType(e.target.value)}
            >
              {subCategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div className="product-field">
            <label>Soo gadashada ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>

          <div className="product-field">
            <label>Qiimaha iibka ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>

          <div className="product-field">
            <label>Kaydka (xabo)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </div>

          <div className="product-field">
            <label>Goorta ay dhacayso (Expiry)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>

          <div className="product-field">
            <label>Sawirka alaabta</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageFile(e, (url) => setImage(url))}
            />
          </div>

          <button type="submit" className="primary-btn product-submit-btn">
            + Kaydi
          </button>
        </form>

        <div className="csv-import-bar">
          <label className="csv-import-label">
            <span>Soo rar Excel / CSV (Magaca, Soo gadasho, Iibka, Kaydka, Nooca, Dhicidda):</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvImport}
            />
          </label>
          {importStatus && <small className="csv-import-status">{importStatus}</small>}
        </div>
      </section>

      <section className="content-panel bottom-stock-warning-panel">
        <div className="panel-heading">
          <h3>⚠️ Digniinta kaydka yaraanaya & alaabta dhacaysa ({warningItems.length})</h3>
        </div>
        {warningItems.length === 0 ? (
          <p className="sales-empty-msg">
            Kaydka oo dhan waa fiican yahay — ma jirto alaab yaraanaysa ama dhacaysa.
          </p>
        ) : (
          <div className="stock-warning-list">
            {warningItems.map((item) => {
              const stockVal = Number(item.stock) || 0;
              const expStatus = isExpiredOrSoon(item.expiryDate, date);
              const reasons = [];
              if (stockVal <= 0) reasons.push("Kaydku wuu dhammaaday (0 xabo)");
              else if (stockVal <= 5) reasons.push(`Kaydku wuu yaraanayaa (${stockVal} xabo)`);
              if (expStatus.expired) reasons.push(`Waqtigii wuu dhacay (${item.expiryDate})`);
              else if (expStatus.soon) reasons.push(`Waqtiga dhicidda ayuu u dhaw yahay (${item.expiryDate})`);

              return (
                <div key={item.id} className="stock-warning-item">
                  <strong>{item.name}</strong>
                  <span>{reasons.join(" • ")}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
