import React, { useEffect, useMemo, useState } from "react";
import RegisterPage from "./pages/RegisterPage";
import SalesPage from "./pages/SalesPage";
import ProductsPage from "./pages/ProductsPage";
import DebtsPage from "./pages/DebtsPage";
import ExpensesPage from "./pages/ExpensesPage";
import ReportsPage from "./pages/ReportsPage";
import "./App.css";

const STORAGE_KEY = "qaybiye_pos_state_v1";

const DEFAULT_PRODUCTS = [
  { id: "p-1", name: "cabitaan", price: 2, cost: 1, stock: 16 },
  { id: "p-2", name: "bariis 25kg", price: 23, cost: 18, stock: 18 },
];

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        shop: null,
        activeTab: "sales",
        date: getTodayStr(),
        products: DEFAULT_PRODUCTS,
        sales: [],
        expenses: [],
        debts: [],
        capital: 0,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      shop: parsed.shop || null,
      activeTab: parsed.activeTab || "sales",
      date: parsed.date || getTodayStr(),
      products: Array.isArray(parsed.products) ? parsed.products : DEFAULT_PRODUCTS,
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      capital: Number(parsed.capital) || 0,
    };
  } catch {
    return {
      shop: null,
      activeTab: "sales",
      date: getTodayStr(),
      products: DEFAULT_PRODUCTS,
      sales: [],
      expenses: [],
      debts: [],
      capital: 0,
    };
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [shop, setShop] = useState(initial.shop);
  const [activeTab, setActiveTab] = useState(initial.activeTab);
  const [date] = useState(initial.date);
  const [products, setProducts] = useState(initial.products);
  const [sales, setSales] = useState(initial.sales);
  const [expenses, setExpenses] = useState(initial.expenses);
  const [debts, setDebts] = useState(initial.debts);
  const [capital, setCapital] = useState(initial.capital);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      const payload = {
        shop,
        activeTab,
        date,
        products,
        sales,
        expenses,
        debts,
        capital,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error("Failed to save state:", err);
    }
  }, [shop, activeTab, date, products, sales, expenses, debts, capital]);

  const handleRegister = (shopData) => {
    setShop(shopData);
    setActiveTab("sales");
    showToast("Ganacsiga si guul leh ayaa loo diiwaangeliyey.");
  };

  const handleLogout = () => {
    setShop(null);
    setSidebarOpen(false);
  };

  const handleCompleteSale = (saleRecord) => {
    const newSale = {
      ...saleRecord,
      id: `s-${Date.now()}`,
    };

    setSales((prev) => [newSale, ...prev]);

    setProducts((prev) =>
      prev.map((prod) => {
        const bought = saleRecord.items.find((i) => i.id === prod.id);
        if (!bought) return prod;
        return {
          ...prod,
          stock: Math.max(0, (Number(prod.stock) || 0) - bought.qty),
        };
      })
    );

    if (saleRecord.remaining > 0) {
      setDebts((prev) => [
        {
          id: `d-${Date.now()}`,
          customer: saleRecord.customerName,
          total: saleRecord.total,
          paid: saleRecord.paid,
          remaining: saleRecord.remaining,
          date: saleRecord.date,
        },
        ...prev,
      ]);
    }

    showToast("Iibka waa la dhammaystiray.");
  };

  const handleAddProduct = (newProd) => {
    setProducts((prev) => [{ ...newProd, id: `p-${Date.now()}` }, ...prev]);
    showToast("Alaabta waa la kaydiyey.");
  };

  const handleUpdateProduct = (id, updatedFields) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
    );
    showToast("Alaabta waa la cusboonaysiiyey.");
  };

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast("Alaabta waa la tirtiray.");
  };

  const handlePayDebt = (debtId, payAmount) => {
    setDebts((prev) =>
      prev.map((d) => {
        if (d.id !== debtId) return d;
        const paidSoFar = (Number(d.paid) || 0) + payAmount;
        const remainingNow = Math.max(0, (Number(d.remaining) || 0) - payAmount);
        return { ...d, paid: paidSoFar, remaining: remainingNow };
      })
    );
    showToast("Lacagta daynta waa la qabtay.");
  };

  const handleAddExpense = (exp) => {
    setExpenses((prev) => [{ ...exp, id: `e-${Date.now()}` }, ...prev]);
    showToast("Kharashka waa la diiwaangeliyey.");
  };

  const handleDeleteExpense = (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast("Kharashka waa la tirtiray.");
  };

  const handleRestoreBackup = (data) => {
    if (!data || typeof data !== "object") return;
    if (data.shop) setShop(data.shop);
    if (Array.isArray(data.products)) setProducts(data.products);
    if (Array.isArray(data.sales)) setSales(data.sales);
    if (Array.isArray(data.expenses)) setExpenses(data.expenses);
    if (Array.isArray(data.debts)) setDebts(data.debts);
    if (typeof data.capital === "number") setCapital(data.capital);
    showToast("Xogta backup-ka waa la soo celiyey.");
  };

  const backupData = useMemo(
    () => ({
      shop,
      products,
      sales,
      expenses,
      debts,
      capital,
    }),
    [shop, products, sales, expenses, debts, capital]
  );

  if (!shop) {
    return <RegisterPage onRegister={handleRegister} />;
  }

  const navItems = [
    { id: "sales", label: "Iibi", icon: "🛒" },
    { id: "products", label: "Alaabta", icon: "📦" },
    { id: "debts", label: "Dayn", icon: "🤝" },
    { id: "expenses", label: "Kharash", icon: "🧾" },
    { id: "reports", label: "Xisaabta guud", icon: "📊" },
  ];

  const ownerInitial = (shop.ownerName || shop.name || "Q")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div>
          <div className="brand-row">
            <div className="brand-logo">Q</div>
            <div>
              <h2>QAYBIYE</h2>
              <small>XISAABTA GANACSIGA</small>
            </div>
          </div>

          <div className="shop-card">
            <div className="shop-avatar">{ownerInitial}</div>
            <div>
              <strong>{shop.name || "Ganacsi"}</strong>
              <small>{shop.category || "Dukaan"}</small>
            </div>
          </div>

          <div className="nav-section-title">BOGAGGA</div>
          <nav className="nav-list">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activeTab === item.id ? "active" : ""}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                <span>
                  {item.icon} {item.label}
                </span>
                {activeTab === item.id && <span>›</span>}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div>
            <span className="status-dot">●</span> Nidaamka POS • Kayd otomaatig ah
          </div>
          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
          >
            Ka bax
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              ☰
            </button>
            <span>
              Ku soo dhowow, <strong>{shop.ownerName || "Ganacsade"}</strong>
            </span>
          </div>

          <div className="topbar-right">
            <span className="online-pill">• Shaqaynaya</span>
            <span className="user-badge">{ownerInitial}</span>
          </div>
        </header>

        <main className="page-content">
          {activeTab === "sales" && (
            <SalesPage
              date={date}
              products={products}
              onCompleteSale={handleCompleteSale}
            />
          )}

          {activeTab === "products" && (
            <ProductsPage
              date={date}
              products={products}
              addProduct={handleAddProduct}
              updateProduct={handleUpdateProduct}
              deleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === "debts" && (
            <DebtsPage
              date={date}
              debts={debts}
              onPayDebt={handlePayDebt}
            />
          )}

          {activeTab === "expenses" && (
            <ExpensesPage
              date={date}
              expenses={expenses}
              addExpense={handleAddExpense}
              deleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === "reports" && (
            <ReportsPage
              date={date}
              sales={sales}
              expenses={expenses}
              products={products}
              debts={debts}
              capital={capital}
              setCapital={setCapital}
              backupData={backupData}
              onRestoreBackup={handleRestoreBackup}
            />
          )}
        </main>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
