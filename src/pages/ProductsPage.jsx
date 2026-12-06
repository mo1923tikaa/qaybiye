import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./ProductsPage.css";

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

export default function ProductsPage({
  date,
  products = [],
  addProduct,
  updateProduct,
  deleteProduct,
}) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [image, setImage] = useState("");

  const [filterText, setFilterText] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [importStatus, setImportStatus] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    cost: "",
    price: "",
    stock: "",
    image: "",
  });

  const handleImageFile = (e, onLoaded) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onLoaded(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProduct({
      name: name.trim(),
      cost: Number(cost) || 0,
      price: Number(price) || 0,
      stock: Math.max(0, Number(stock) || 0),
      image,
    });

    setName("");
    setCost("");
    setPrice("");
    setStock("");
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

        parsedItems.push({
          name: prodName,
          cost: costVal,
          price: priceVal,
          stock: stockVal,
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
      cost: String(product.cost ?? ""),
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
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
      cost: Number(editForm.cost) || 0,
      price: Number(editForm.price) || 0,
      stock: Math.max(0, Number(editForm.stock) || 0),
      image: editForm.image || "",
    });
    setEditingId(null);
  };

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return products.filter((p) => {
      const matchesName = !q || (p.name || "").toLowerCase().includes(q);
      const stockVal = Number(p.stock) || 0;
      if (!matchesName) return false;
      if (stockFilter === "low") return stockVal > 0 && stockVal <= 5;
      if (stockFilter === "out") return stockVal <= 0;
      return true;
    });
  }, [products, filterText, stockFilter]);

  const totalInventoryCost = useMemo(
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

  return (
    <>
      <PageHeader
        title="Alaabta & Kaydka"
        subtitle="Diiwaangeli qiimaha soo gadashada, qiimaha iibka, sawirka, iyo tirada kaydka."
        date={date}
      />

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Ku dar alaab cusub</h3>
          <small>
            Wadarta kaydka: <strong>{totalUnits} xabo</strong> • Qiimaha kaydka:{" "}
            <strong>{money(totalInventoryCost)}</strong>
          </small>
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
            <span>Soo rar Excel / CSV (Magaca, Qiimaha, Kaydka):</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvImport}
            />
          </label>
          {importStatus && <small className="csv-import-status">{importStatus}</small>}
        </div>
      </section>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Liiska alaabta ({filteredProducts.length})</h3>
          <div className="product-filter-controls">
            <div className="stock-filter-pills">
              <button
                type="button"
                className={`secondary-mini-btn ${stockFilter === "all" ? "active-filter" : ""}`}
                onClick={() => setStockFilter("all")}
              >
                Dhammaan
              </button>
              <button
                type="button"
                className={`secondary-mini-btn ${stockFilter === "low" ? "active-filter" : ""}`}
                onClick={() => setStockFilter("low")}
              >
                Kayd yar
              </button>
              <button
                type="button"
                className={`secondary-mini-btn ${stockFilter === "out" ? "active-filter" : ""}`}
                onClick={() => setStockFilter("out")}
              >
                Dhammaaday
              </button>
            </div>
            <input
              type="text"
              className="product-search-input"
              placeholder="Raadi alaab..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sawir</th>
                <th>Alaabta</th>
                <th>Soo gadasho</th>
                <th>Iibka</th>
                <th>Faa'iido / xabo</th>
                <th>Kaydka</th>
                <th>Ficil</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const isEditing = editingId === p.id;
                const costVal = Number(p.cost) || 0;
                const priceVal = Number(p.price) || 0;
                const stockVal = Number(p.stock) || 0;
                const unitProfit = priceVal - costVal;

                return (
                  <tr key={p.id}>
                    <td>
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
                          className="product-thumb-img"
                        />
                      ) : (
                        <span>—</span>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          className="inline-input"
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm({ ...editForm, name: e.target.value })
                          }
                        />
                      ) : (
                        <strong>{p.name}</strong>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.01"
                          className="inline-input small-num"
                          value={editForm.cost}
                          onChange={(e) =>
                            setEditForm({ ...editForm, cost: e.target.value })
                          }
                        />
                      ) : (
                        money(costVal)
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.01"
                          className="inline-input small-num"
                          value={editForm.price}
                          onChange={(e) =>
                            setEditForm({ ...editForm, price: e.target.value })
                          }
                        />
                      ) : (
                        <strong>{money(priceVal)}</strong>
                      )}
                    </td>

                    <td>
                      <span
                        className={
                          unitProfit >= 0 ? "profit-positive" : "profit-negative"
                        }
                      >
                        {money(unitProfit)}
                      </span>
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          step="1"
                          className="inline-input small-num"
                          value={editForm.stock}
                          onChange={(e) =>
                            setEditForm({ ...editForm, stock: e.target.value })
                          }
                        />
                      ) : (
                        <span
                          className={`stock-badge ${
                            stockVal <= 5 ? "low-stock" : ""
                          }`}
                        >
                          {stockVal} xabo
                        </span>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <div className="action-row">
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
                        </div>
                      ) : (
                        <div className="action-row">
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
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="7" className="table-empty">
                    Weli alaab lama diiwaangelin ama lama helin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
