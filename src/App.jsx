import React, { useEffect, useMemo, useState } from "react";
import RegisterPage from "./pages/RegisterPage";
import SalesPage from "./pages/SalesPage";
import ProductsPage from "./pages/ProductsPage";
import DebtsPage from "./pages/DebtsPage";
import ExpensesPage from "./pages/ExpensesPage";
import ReportsPage from "./pages/ReportsPage";
import { SalesSummaryStrip, BottomNavBar } from "./components/BottomNavAndSalesSummary";
import "./App.css";

const STORAGE_KEY = "qaybiye_pos_state_v2";
const LEGACY_STORAGE_KEY = "qaybiye_pos_state_v1";

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getDaysElapsed(startDateStr, currentDateStr) {
  if (!startDateStr || !currentDateStr) return 0;
  const start = new Date(startDateStr.slice(0, 10) + "T00:00:00");
  const current = new Date(currentDateStr.slice(0, 10) + "T00:00:00");
  if (Number.isNaN(start.getTime()) || Number.isNaN(current.getTime())) return 0;
  return Math.floor((current - start) / (1000 * 60 * 60 * 24));
}

function isExpenseDeducted(expense, currentDateStr) {
  if (!expense) return false;
  if (expense.type === "monthly") {
    return getDaysElapsed(expense.date, currentDateStr) >= 30;
  }
  return true;
}

function getSaleTotal(sale) {
  if (typeof sale.total === "number") return Number(sale.total) || 0;
  if (Array.isArray(sale.items)) {
    return sale.items.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0),
      0
    );
  }
  return 0;
}

function getSaleGrossProfit(sale, products) {
  const total = getSaleTotal(sale);
  const saleCost =
    typeof sale.cost === "number"
      ? Number(sale.cost) || 0
      : Array.isArray(sale.items)
      ? sale.items.reduce((sum, item) => {
          const matchedProd = products.find((p) => p.id === item.id);
          const unitCost =
            typeof item.cost === "number"
              ? Number(item.cost) || 0
              : Number(matchedProd?.cost) || 0;
          return sum + unitCost * (Number(item.qty) || 0);
        }, 0)
      : 0;
  return total - saleCost;
}

function createEmptyState() {
  return {
    shop: null,
    activeTab: "sales",
    date: getTodayStr(),
    products: [],
    sales: [],
    expenses: [],
    debts: [],
    supplierDebts: [],
    capital: 0,
  };
}

function loadInitialState() {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyState();
    }
    const parsed = JSON.parse(raw);
    return {
      shop: parsed.shop || null,
      activeTab: parsed.activeTab || "sales",
      date: parsed.date || getTodayStr(),
      products: Array.isArray(parsed.products) ? parsed.products : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      supplierDebts: Array.isArray(parsed.supplierDebts) ? parsed.supplierDebts : [],
      capital: Number(parsed.capital) || 0,
    };
  } catch {
    return createEmptyState();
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
  const [supplierDebts, setSupplierDebts] = useState(initial.supplierDebts);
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
        supplierDebts,
        capital,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error("Failed to save state:", err);
    }
  }, [shop, activeTab, date, products, sales, expenses, debts, supplierDebts, capital]);

  const handleRegister = (shopData) => {
    setShop(shopData);
    setActiveTab("sales");
    setProducts([]);
    setSales([]);
    setExpenses([]);
    setDebts([]);
    setSupplierDebts([]);
    setCapital(0);
    showToast("Ganacsiga si guul leh ayaa loo diiwaangeliyey.");
  };

  const handleLogout = () => {
    setShop(null);
    setActiveTab("sales");
    setProducts([]);
    setSales([]);
    setExpenses([]);
    setDebts([]);
    setSupplierDebts([]);
    setCapital(0);
    setSidebarOpen(false);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  };

  const handleCompleteSale = (saleRecord) => {
    const newSale = {
      ...saleRecord,
      id: `s-${Date.now()}`,
      date: saleRecord.date || getTodayStr(),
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
          phone: saleRecord.customerPhone || "",
          total: saleRecord.total,
          paid: saleRecord.paid,
          remaining: saleRecord.remaining,
          date: saleRecord.date || getTodayStr(),
        },
        ...prev,
      ]);
    }

    showToast("Iibka waa la dhammaystiray.");
  };

  const handleAddProduct = (newProdOrList) => {
    const items = Array.isArray(newProdOrList) ? newProdOrList : [newProdOrList];
    const stamp = Date.now();
    const created = items
      .filter((item) => item && String(item.name || "").trim())
      .map((item, idx) => ({
        ...item,
        name: String(item.name).trim(),
        cost: Number(item.cost) || 0,
        price: Number(item.price) || 0,
        stock: Math.max(0, Number(item.stock) || 0),
        image: item.image || "",
        id: item.id || `p-${stamp}-${idx}`,
      }));

    if (created.length === 0) return;
    setProducts((prev) => [...created, ...prev]);
    showToast(
      created.length > 1
        ? `${created.length} alaab ayaa laga soo raray faylka.`
        : "Alaabta waa la kaydiyey."
    );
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

  const handleAddSupplierDebt = (entry) => {
    const total = Math.max(0, Number(entry.total) || 0);
    const paid = Math.min(total, Math.max(0, Number(entry.paid) || 0));
    const remaining = Math.max(0, total - paid);
    setSupplierDebts((prev) => [
      {
        id: `sd-${Date.now()}`,
        wholesaler: (entry.wholesaler || "").trim() || "Tukaan jumlo",
        phone: (entry.phone || "").trim(),
        note: (entry.note || "").trim(),
        total,
        paid,
        remaining,
        date: entry.date || getTodayStr(),
      },
      ...prev,
    ]);
    showToast("Daynta tukaanka jumlada waa la diiwaangeliyey.");
  };

  const handlePaySupplierDebt = (id, payAmount) => {
    setSupplierDebts((prev) =>
      prev.map((sd) => {
        if (sd.id !== id) return sd;
        const paidSoFar = (Number(sd.paid) || 0) + payAmount;
        const remainingNow = Math.max(0, (Number(sd.remaining) || 0) - payAmount);
        return { ...sd, paid: paidSoFar, remaining: remainingNow };
      })
    );
    showToast("Lacagta daynta jumlada waa la bixiyey.");
  };

  const handleDeleteSupplierDebt = (id) => {
    setSupplierDebts((prev) => prev.filter((sd) => sd.id !== id));
    showToast("Diiwaanka daynta jumlada waa la tirtiray.");
  };

  const handleAddExpense = (exp) => {
    setExpenses((prev) => [
      { ...exp, id: `e-${Date.now()}`, date: exp.date || getTodayStr() },
      ...prev,
    ]);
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
    if (Array.isArray(data.supplierDebts)) setSupplierDebts(data.supplierDebts);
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
      supplierDebts,
      capital,
    }),
    [shop, products, sales, expenses, debts, supplierDebts, capital]
  );

  const missingDebtTotal = useMemo(
    () => debts.reduce((sum, d) => sum + (Number(d.remaining) || 0), 0),
    [debts]
  );

  const salesMetrics = useMemo(() => {
    const activeDateStr = date || getTodayStr();
    const todaySales = sales
      .filter((s) => (s.date || "").slice(0, 10) === activeDateStr)
      .reduce((sum, s) => sum + getSaleTotal(s), 0);

    const grossSales = sales.reduce((sum, s) => sum + getSaleTotal(s), 0);
    const grossProfit = sales.reduce(
      (sum, s) => sum + getSaleGrossProfit(s, products),
      0
    );
    const totalExpenses = expenses
      .filter((e) => isExpenseDeducted(e, activeDateStr))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const netProfitOrLoss = grossProfit - totalExpenses;

    return {
      todaySales,
      grossSales,
      netProfitOrLoss,
    };
  }, [sales, products, expenses, date]);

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
              <strong>{shop.name || ""}</strong>
              <small>{shop.category || ""}</small>
            </div>
          </div>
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

      <div className="main-content pb-20">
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
              Ku soo dhowow, <strong>{shop.ownerName || ""}</strong>
            </span>
          </div>

          <div className="topbar-right">
            <span className="online-pill">• Shaqaynaya</span>
            <span className="user-badge">{ownerInitial}</span>
          </div>
        </header>

        <main className="page-content">
          {activeTab === "sales" && (
            <>
              <SalesSummaryStrip
                todaySales={salesMetrics.todaySales}
                grossSales={salesMetrics.grossSales}
                netProfitOrLoss={salesMetrics.netProfitOrLoss}
                missingDebtTotal={missingDebtTotal}
                onOpenDebts={() => setActiveTab("debts")}
              />
              <SalesPage
                date={date}
                products={products}
                missingDebtTotal={missingDebtTotal}
                onOpenDebts={() => setActiveTab("debts")}
                onCompleteSale={handleCompleteSale}
              />
            </>
          )}

          {activeTab === "products" && (
            <ProductsPage
              date={date}
              shopCategory={shop?.category || ""}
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
              supplierDebts={supplierDebts}
              onPayDebt={handlePayDebt}
              onAddSupplierDebt={handleAddSupplierDebt}
              onPaySupplierDebt={handlePaySupplierDebt}
              onDeleteSupplierDebt={handleDeleteSupplierDebt}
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

      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={(tabId) => {
          setActiveTab(tabId);
          setSidebarOpen(false);
        }}
        items={navItems}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}




