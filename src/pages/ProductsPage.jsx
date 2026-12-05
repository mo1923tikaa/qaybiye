import React, { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { money } from "../utils/helpers";
import "./ProductsPage.css";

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
  const [filterText, setFilterText] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    cost: "",
    price: "",
    stock: "",
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProduct({
      name: name.trim(),
      cost: Number(cost) || 0,
      price: Number(price) || 0,
      stock: Math.max(0, Number(stock) || 0),
    });

    setName("");
    setCost("");
    setPrice("");
    setStock("");
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setEditForm({
      name: product.name,
      cost: String(product.cost ?? ""),
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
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
    });
    setEditingId(null);
  };

  const filteredProducts = useMemo(
    () =>
      products.filter((p) =>
        (p.name || "").toLowerCase().includes(filterText.toLowerCase())
      ),
    [products, filterText]
  );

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
        subtitle="Diiwaangeli qiimaha soo gadashada, qiimaha iibka, iyo tirada kaydka."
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

          <button type="submit" className="primary-btn product-submit-btn">
            + Kaydi
          </button>
        </form>
      </section>

      <section className="content-panel">
        <div className="panel-heading">
          <h3>Liiska alaabta ({filteredProducts.length})</h3>
          <input
            type="text"
            className="product-search-input"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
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
                  <td colSpan="6" className="table-empty">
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
