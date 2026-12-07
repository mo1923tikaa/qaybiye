import React, { useEffect, useMemo, useState } from "react";
import SalesPage from "./pages/SalesPage";
import ProductsPage from "./pages/ProductsPage";
import DebtsPage from "./pages/DebtsPage";
import ExpensesPage from "./pages/ExpensesPage";
import ReportsPage from "./pages/ReportsPage";
import { SalesSummaryStrip, BottomNavBar } from "./components/BottomNavAndSalesSummary";
import "./App.css";

const STORAGE_KEY = "qaybiye_pos_state_v3";
const LEGACY_KEYS = ["qaybiye_pos_state_v2", "qaybiye_pos_state_v1"];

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
    workspaceMode: null,
    showModeChoice: false,
    currentUserRole: "owner",
    activeStaffName: "",
    staffList: [],
    lang: "so",
    activeTab: "debts_receivable",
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
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return {
      shop: parsed.shop || null,
      workspaceMode: parsed.workspaceMode || null,
      showModeChoice: Boolean(parsed.showModeChoice),
      currentUserRole: parsed.currentUserRole || "owner",
      activeStaffName: parsed.activeStaffName || "",
      staffList: Array.isArray(parsed.staffList) ? parsed.staffList : [],
      lang: parsed.lang === "en" ? "en" : "so",
      activeTab: parsed.activeTab || "debts_receivable",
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
  const [workspaceMode, setWorkspaceMode] = useState(initial.workspaceMode);
  const [showModeChoice, setShowModeChoice] = useState(initial.showModeChoice);
  const [pendingMode, setPendingMode] = useState(null);
  const [currentUserRole, setCurrentUserRole] = useState(initial.currentUserRole);
  const [activeStaffName, setActiveStaffName] = useState(initial.activeStaffName);
  const [staffList, setStaffList] = useState(initial.staffList);
  const [lang, setLang] = useState(initial.lang);
  const [activeTab, setActiveTab] = useState(initial.activeTab);
  const [date] = useState(initial.date);
  const [products, setProducts] = useState(initial.products);
  const [sales, setSales] = useState(initial.sales);
  const [expenses, setExpenses] = useState(initial.expenses);
  const [debts, setDebts] = useState(initial.debts);
  const [supplierDebts, setSupplierDebts] = useState(initial.supplierDebts);
  const [capital, setCapital] = useState(initial.capital);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState("");

  // Registration form states
  const [regShopName, setRegShopName] = useState("");
  const [regOwnerName, setRegOwnerName] = useState("");
  const [regCategory, setRegCategory] = useState("Dharka");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regError, setRegError] = useState("");

  // Staff login / add states
  const [staffNameInput, setStaffNameInput] = useState("");
  const [staffPassInput, setStaffPassInput] = useState("");
  const [staffError, setStaffError] = useState("");
  const [loginStaffName, setLoginStaffName] = useState("");
  const [loginStaffPass, setLoginStaffPass] = useState("");
  const [loginStaffError, setLoginStaffError] = useState("");

  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          shop,
          workspaceMode,
          showModeChoice,
          currentUserRole,
          activeStaffName,
          staffList,
          lang,
          activeTab,
          date,
          products,
          sales,
          expenses,
          debts,
          supplierDebts,
          capital,
        })
      );
    } catch (err) {
      console.error("Failed to save state:", err);
    }
  }, [
    shop,
    workspaceMode,
    showModeChoice,
    currentUserRole,
    activeStaffName,
    staffList,
    lang,
    activeTab,
    date,
    products,
    sales,
    expenses,
    debts,
    supplierDebts,
    capital,
  ]);

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (!regShopName.trim() || !regOwnerName.trim()) {
      setRegError(lang === "en" ? "Enter shop and owner name." : "Fadlan geli magaca ganacsiga iyo milkiilaha.");
      return;
    }
    if (regPassword.length < 4) {
      setRegError(lang === "en" ? "Password must be at least 4 characters." : "Password-ku waa inuu ka koobnaadaa ugu yaraan 4 xaraf.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError(lang === "en" ? "Passwords do not match." : "Password-ka iyo Xaqiiji Password isma laha.");
      return;
    }

    setRegError("");
    setShop({
      name: regShopName.trim(),
      ownerName: regOwnerName.trim(),
      category: regCategory,
      password: regPassword,
    });
    setWorkspaceMode(null);
    setPendingMode(null);
    setShowModeChoice(true);
    setCurrentUserRole("owner");
    setActiveStaffName("");
    setStaffList([]);
    setProducts([]);
    setSales([]);
    setExpenses([]);
    setDebts([]);
    setSupplierDebts([]);
    setCapital(0);
    setRegPassword("");
    setRegConfirmPassword("");
    showToast(lang === "en" ? "Account created." : "Akoonka waa la sameeyey.");
  };

  const handleConfirmWorkspaceMode = () => {
    if (!pendingMode) return;
    setWorkspaceMode(pendingMode);
    setShowModeChoice(false);
    if (pendingMode === "debt_only") {
      setActiveTab("debts_receivable");
    } else {
      setActiveTab("sales");
    }
  };

  const performLogout = () => {
    setShop(null);
    setRegShopName("");
    setRegOwnerName("");
    setRegCategory("Dharka");
    setRegPassword("");
    setRegConfirmPassword("");
    setRegError("");
    setWorkspaceMode(null);
    setPendingMode(null);
    setShowModeChoice(false);
    setCurrentUserRole("owner");
    setActiveStaffName("");
    setStaffList([]);
    setProducts([]);
    setSales([]);
    setExpenses([]);
    setDebts([]);
    setSupplierDebts([]);
    setCapital(0);
    setSidebarOpen(false);
    setSettingsOpen(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleAddStaff = (e) => {
    e.preventDefault();
    if (currentUserRole !== "owner") return;
    if (staffList.length >= 3) {
      setStaffError(lang === "en" ? "Maximum 3 staff allowed." : "Ugu badnaan 3 shaqaale ayaa la ogol yahay.");
      return;
    }
    if (!staffNameInput.trim() || staffPassInput.length < 4) {
      setStaffError(lang === "en" ? "Enter name and password (min 4 chars)." : "Geli magaca shaqaalaha iyo password (ugu yaraan 4 xaraf).");
      return;
    }
    setStaffError("");
    setStaffList((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        name: staffNameInput.trim(),
        password: staffPassInput,
      },
    ]);
    setStaffNameInput("");
    setStaffPassInput("");
    showToast(lang === "en" ? "Staff added." : "Shaqaalaha waa lagu daray.");
  };

  const handleRemoveStaff = (id) => {
    if (currentUserRole !== "owner") return;
    setStaffList((prev) => prev.filter((s) => s.id !== id));
  };

  const handleStaffLogin = (e) => {
    e.preventDefault();
    const found = staffList.find(
      (s) =>
        s.name.toLowerCase() === loginStaffName.trim().toLowerCase() &&
        s.password === loginStaffPass
    );
    if (!found) {
      setLoginStaffError(lang === "en" ? "Invalid staff name or password." : "Magaca shaqaalaha ama password-ku waa khalad.");
      return;
    }
    setLoginStaffError("");
    setCurrentUserRole("staff");
    setActiveStaffName(found.name);
    setActiveTab("sales");
    setSettingsOpen(false);
    showToast(lang === "en" ? `Logged in as ${found.name}` : `Waxaad u gashay shaqaale: ${found.name}`);
  };

  const handleReturnToOwner = () => {
    setCurrentUserRole("owner");
    setActiveStaffName("");
    setSettingsOpen(false);
    showToast(lang === "en" ? "Switched back to owner." : "Waxaad ku laabatay milkiilaha.");
  };

  const handleCompleteSale = (saleRecord) => {
    const newSale = {
      ...saleRecord,
      id: `s-${Date.now()}`,
      date: saleRecord.date || getTodayStr(),
      soldBy: currentUserRole === "staff" ? activeStaffName : shop?.ownerName || "Owner",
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
          itemsSummary: saleRecord.items.map((i) => `${i.name} (x${i.qty})`).join(", "),
          date: saleRecord.date || getTodayStr(),
        },
        ...prev,
      ]);
    }

    showToast(lang === "en" ? "Sale completed." : "Iibka waa la dhammaystiray.");
  };

  const handleAddDebtDirect = (entry) => {
    const total = Math.max(0, Number(entry.total) || 0);
    const paid = Math.min(total, Math.max(0, Number(entry.paid) || 0));
    const remaining = Math.max(0, total - paid);
    setDebts((prev) => [
      {
        id: `d-${Date.now()}`,
        customer: (entry.customer || "").trim() || "Macmiil",
        phone: (entry.phone || "").trim(),
        itemsSummary: (entry.itemsSummary || "").trim(),
        total,
        paid,
        remaining,
        date: entry.date || getTodayStr(),
      },
      ...prev,
    ]);
    showToast(lang === "en" ? "Customer debt saved." : "Daynta macmiilka waa la kaydiyey.");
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
    showToast(lang === "en" ? "Payment recorded." : "Lacagta daynta waa la qabtay.");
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
    showToast(lang === "en" ? "Owed debt saved." : "Daynta lagugu leeyahay waa la diiwaangeliyey.");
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
    showToast(lang === "en" ? "Supplier payment recorded." : "Lacagta daynta waa la bixiyey.");
  };

  const handleDeleteSupplierDebt = (id) => {
    requestConfirmation(
      lang === "en" ? "Are you sure you want to delete this?" : "Ma hubtaa inaad tirtirto?",
      () => {
        setSupplierDebts((prev) => prev.filter((sd) => sd.id !== id));
        showToast(lang === "en" ? "Supplier debt deleted." : "Dayntii lagugu lahaa waa la tirtiray.");
      }
    );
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
    showToast(lang === "en" ? "Product saved." : "Alaabta waa la kaydiyey.");
  };

  const handleUpdateProduct = (id, updatedFields) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
    );
    showToast(lang === "en" ? "Product updated." : "Alaabta waa la cusboonaysiiyey.");
  };

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast(lang === "en" ? "Product deleted." : "Alaabta waa la tirtiray.");
  };

  const handleAddExpense = (exp) => {
    setExpenses((prev) => [
      { ...exp, id: `e-${Date.now()}`, date: exp.date || getTodayStr() },
      ...prev,
    ]);
    showToast(lang === "en" ? "Expense added." : "Kharashka waa la diiwaangeliyey.");
  };

  const handleDeleteExpense = (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast(lang === "en" ? "Expense deleted." : "Kharashka waa la tirtiray.");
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
    showToast(lang === "en" ? "Backup restored." : "Xogta backup-ka waa la soo celiyey.");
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

    return {
      todaySales,
      grossSales,
      netProfitOrLoss: grossProfit - totalExpenses,
    };
  }, [sales, products, expenses, date]);

  // 1. Registration screen with Password + Confirm Password
  if (!shop) {
    return (
      <div className="reg-shell">
        <form
          className="reg-card"
          onSubmit={handleRegisterSubmit}
          autoComplete="off"
        >
          <input
            type="text"
            name="prevent_autofill_user"
            autoComplete="username"
            tabIndex={-1}
            aria-hidden="true"
            className="autofill-decoy-input"
          />
          <input
            type="password"
            name="prevent_autofill_pass"
            autoComplete="current-password"
            tabIndex={-1}
            aria-hidden="true"
            className="autofill-decoy-input"
          />
          <div className="brand-row">
            <div className="brand-logo">Q</div>
            <div>
              <h2>QAYBIYE</h2>
              <small>{lang === "en" ? "Business & Debt Registration" : "Diiwaangelinta Ganacsiga & Daynta"}</small>
            </div>
          </div>

          {regError && <div className="reg-error-box">{regError}</div>}

          <div className="checkout-field">
            <label>{lang === "en" ? "Shop Name" : "Magaca ganacsiga"}</label>
            <input
              type="text"
              value={regShopName}
              onChange={(e) => setRegShopName(e.target.value)}
              required
            />
          </div>

          <div className="checkout-field">
            <label>{lang === "en" ? "Owner Name" : "Magaca milkiilaha"}</label>
            <input
              type="text"
              value={regOwnerName}
              onChange={(e) => setRegOwnerName(e.target.value)}
              required
            />
          </div>

          <div className="checkout-field">
            <label>{lang === "en" ? "Business Type" : "Nooca ganacsiga"}</label>
            <select value={regCategory} onChange={(e) => setRegCategory(e.target.value)}>
              <option value="Dharka">Dharka</option>
              <option value="Farmashiyo">Farmashiyo</option>
              <option value="Makhaayad">Makhaayad</option>
              <option value="Dukaan">Dukaan</option>
              <option value="Supermarket">Supermarket</option>
              <option value="Elektaroonig">Elektaroonig</option>
              <option value="Jumlo">Jumlo</option>
            </select>
          </div>

          <div className="checkout-field">
            <label>{lang === "en" ? "Password" : "Password"}</label>
            <input
              type="password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              required
            />
          </div>

          <div className="checkout-field">
            <label>{lang === "en" ? "Confirm Password" : "Xaqiiji Password"}</label>
            <input
              type="password"
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="primary-btn">
            {lang === "en" ? "Register & Continue" : "Is diiwaangeli / Gal"}
          </button>
        </form>
      </div>
    );
  }

  // 2. Blocking 2-choice screen (Design 4) - locked until one option is selected
  if (showModeChoice || !workspaceMode) {
    return (
      <div className="reg-shell">
        <div className="choice-card-v4">
          <div className="choice-step-tag">Tallaabada 1 ee 2</div>
          <h2>Dooro qaabka nidaamka</h2>
          <p className="choice-subtitle">
            Dooro qaabka ugu habboon ganacsigaaga si aad u bilowdo.
          </p>

          <div className="choice-stack-v4">
            <button
              type="button"
              className={`choice-tile-v4 ${pendingMode === "full" ? "selected" : ""}`}
              onClick={() => setPendingMode("full")}
            >
              <span className="choice-tile-icon">🏪</span>
              <span className="choice-tile-content">
                <strong>Maamul ganacsigaaga oo dhan</strong>
                <small>(iibka , alaabta bakhaarka , kharashka , faa'iidada , daynta)</small>
              </span>
            </button>

            <button
              type="button"
              className={`choice-tile-v4 ${pendingMode === "debt_only" ? "selected" : ""}`}
              onClick={() => setPendingMode("debt_only")}
            >
              <span className="choice-tile-icon">🧾</span>
              <span className="choice-tile-content">
                <strong>Maamul Daynta ganacsigaaga</strong>
                <small>
                  (Daynta aad ku leedahay macaamiisha , Daynta uu kugu leeyahay tukaanka jumlada ama qofka aad alaabta ka soo qaadatid)
                </small>
              </span>
            </button>
          </div>

          <button
            type="button"
            className="primary-btn choice-continue-btn"
            disabled={!pendingMode}
            onClick={handleConfirmWorkspaceMode}
          >
            Sii wad
          </button>

          <button
            type="button"
            className="choice-back-link"
            onClick={() => requestConfirmation(lang === "en" ? "Are you sure you want to log out?" : "Ma hubtaa inaad ka baxdo akoonka?", performLogout)}
          >
            Ka bax
          </button>
        </div>
      </div>
    );
  }

  const isDebtOnlyMode = workspaceMode === "debt_only";
  const isStaff = currentUserRole === "staff";

  const navItems = isDebtOnlyMode
    ? [
        {
          id: "debts_receivable",
          label: lang === "en" ? "Owed to You" : "Daynta aad leedahay",
          icon: "📤",
        },
        {
          id: "debts_payable",
          label: lang === "en" ? "You Owe" : "Daynta lagugu leeyahay",
          icon: "📥",
        },
      ]
    : isStaff
    ? [{ id: "sales", label: lang === "en" ? "Sales" : "Iibi", icon: "🛒" }]
    : [
        { id: "sales", label: lang === "en" ? "Sales" : "Iibi", icon: "🛒" },
        { id: "products", label: lang === "en" ? "Products" : "Alaabta", icon: "📦" },
        { id: "debts", label: lang === "en" ? "Debts" : "Dayn", icon: "🤝" },
        { id: "expenses", label: lang === "en" ? "Expenses" : "Kharash", icon: "🧾" },
        { id: "reports", label: lang === "en" ? "Reports" : "Xisaabta guud", icon: "📊" },
      ];

  const ownerInitial = (shop.ownerName || shop.name || "Q").trim().charAt(0).toUpperCase();

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div>
          <div className="brand-row">
            <div className="brand-logo">Q</div>
            <div>
              <h2>QAYBIYE</h2>
              <small>{lang === "en" ? "BUSINESS & DEBT" : "XISAABTA GANACSIGA"}</small>
            </div>
          </div>

          <div className="shop-card">
            <div className="shop-avatar">{ownerInitial}</div>
            <div>
              <strong>{shop.name || ""}</strong>
              <small>
                {isStaff ? `Shaqaale: ${activeStaffName}` : shop.category || ""}
              </small>
            </div>
          </div>
        </div>

        <div className="sidebar-middle-logout">
          <button type="button" className="logout-btn" onClick={() => requestConfirmation(lang === "en" ? "Are you sure you want to log out?" : "Ma hubtaa inaad ka baxdo akoonka?", performLogout)}>
            {lang === "en" ? "Logout" : "Ka bax"}
          </button>
        </div>

        <div className="sidebar-footer">
          <div>
            <span className="status-dot">●</span> {lang === "en" ? "POS Active" : "Nidaamka POS"}
          </div>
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
              {lang === "en" ? "Welcome," : "Ku soo dhowow,"}{" "}
              <strong>{isStaff ? activeStaffName : shop.ownerName || ""}</strong>
            </span>
          </div>

          <div className="topbar-right">
            <select
              aria-label="Language"
              className="lang-select"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="so">SO</option>
              <option value="en">ENG</option>
            </select>

            <button
              type="button"
              className="settings-top-btn"
              onClick={() => setSettingsOpen(true)}
            >
              ⚙ {lang === "en" ? "Settings" : "Settings"}
            </button>
          </div>
        </header>

        <main className="page-content">
          {isDebtOnlyMode ? (
            <DebtsPage
              date={date}
              mode="debt_only"
              section={activeTab === "debts_payable" ? "payable" : "receivable"}
              debts={debts}
              supplierDebts={supplierDebts}
              onAddDebt={handleAddDebtDirect}
              onPayDebt={handlePayDebt}
              onAddSupplierDebt={handleAddSupplierDebt}
              onPaySupplierDebt={handlePaySupplierDebt}
              onDeleteSupplierDebt={handleDeleteSupplierDebt}
            />
          ) : (
            <>
              {activeTab === "sales" && (
                <>
                  {!isStaff && (
                    <SalesSummaryStrip
                      todaySales={salesMetrics.todaySales}
                      grossSales={salesMetrics.grossSales}
                      netProfitOrLoss={salesMetrics.netProfitOrLoss}
                      missingDebtTotal={missingDebtTotal}
                      onOpenDebts={() => setActiveTab("debts")}
                    />
                  )}
                  <SalesPage
                    date={date}
                    products={products}
                    onCompleteSale={handleCompleteSale}
                  />
                </>
              )}

              {!isStaff && activeTab === "products" && (
                <ProductsPage
                  date={date}
                  shopCategory={shop?.category || ""}
                  products={products}
                  addProduct={handleAddProduct}
                  updateProduct={handleUpdateProduct}
                  deleteProduct={handleDeleteProduct}
                />
              )}

              {!isStaff && activeTab === "debts" && (
                <DebtsPage
                  date={date}
                  mode="full"
                  debts={debts}
                  supplierDebts={supplierDebts}
                  onAddDebt={handleAddDebtDirect}
                  onPayDebt={handlePayDebt}
                  onAddSupplierDebt={handleAddSupplierDebt}
                  onPaySupplierDebt={handlePaySupplierDebt}
                  onDeleteSupplierDebt={handleDeleteSupplierDebt}
                />
              )}

              {!isStaff && activeTab === "expenses" && (
                <ExpensesPage
                  date={date}
                  expenses={expenses}
                  addExpense={handleAddExpense}
                  deleteExpense={handleDeleteExpense}
                />
              )}

              {!isStaff && activeTab === "reports" && (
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
            </>
          )}
        </main>
      </div>

      {settingsOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-heading">
              <h3>{lang === "en" ? "Settings & Support" : "Settings & Caawimaad"}</h3>
              <button
                type="button"
                className="secondary-mini-btn"
                onClick={() => setSettingsOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="settings-box">
              <strong>Support WhatsApp</strong>
              <p>Number: <strong>904061923</strong></p>
              <a
                className="whatsapp-link-btn"
                href="https://wa.me/252904061923?text=Asc%2C"
                target="_blank"
                rel="noreferrer"
              >
                Chat WhatsApp (904061923)
              </a>
            </div>

            {currentUserRole === "owner" ? (
              <div className="settings-box">
                <strong>
                  {lang === "en"
                    ? `Staff (Max 3) — ${staffList.length}/3`
                    : `Shaqaalaha (Max 3) — ${staffList.length}/3`}
                </strong>
                <small>
                  {lang === "en"
                    ? "Staff can only make sales."
                    : "Shaqaaluhu kaliya wax ayuu iibin karaa."}
                </small>

                {staffError && <div className="reg-error-box">{staffError}</div>}

                <form className="staff-add-form" onSubmit={handleAddStaff}>
                  <input
                    type="text"
                    name="qaybiye_staff_user_x"
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.target.removeAttribute("readOnly")}
                    placeholder={lang === "en" ? "Staff name" : "Magaca shaqaalaha"}
                    value={staffNameInput}
                    onChange={(e) => setStaffNameInput(e.target.value)}
                    disabled={staffList.length >= 3}
                  />
                  <input
                    type="text"
                    name="qaybiye_staff_code_x"
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.target.removeAttribute("readOnly")}
                    style={{ WebkitTextSecurity: staffPassInput ? "disc" : "none" }}
                    placeholder={lang === "en" ? "Staff password" : "Password shaqaalaha"}
                    value={staffPassInput}
                    onChange={(e) => setStaffPassInput(e.target.value)}
                    disabled={staffList.length >= 3}
                  />
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={staffList.length >= 3}
                  >
                    + Ku dar shaqaale
                  </button>
                </form>

                {staffList.map((st) => (
                  <div key={st.id} className="staff-row">
                    <span>{st.name}</span>
                    <button
                      type="button"
                      className="secondary-mini-btn"
                      onClick={() => handleRemoveStaff(st.id)}
                    >
                      Tir
                    </button>
                  </div>
                ))}

                {staffList.length > 0 && (
                  <form className="staff-login-box" onSubmit={handleStaffLogin}>
                    <strong>{lang === "en" ? "Switch to Staff" : "Gal akoon shaqaale"}</strong>
                    {loginStaffError && <div className="reg-error-box">{loginStaffError}</div>}
                    <input
                      type="text"
                      placeholder={lang === "en" ? "Staff name" : "Magaca shaqaalaha"}
                      value={loginStaffName}
                      onChange={(e) => setLoginStaffName(e.target.value)}
                    />
                    <input
                      type="password"
                      placeholder={lang === "en" ? "Password" : "Password"}
                      value={loginStaffPass}
                      onChange={(e) => setLoginStaffPass(e.target.value)}
                    />
                    <button type="submit" className="secondary-mini-btn">
                      Gal shaqaale ahaan
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="settings-box">
                <p>
                  {lang === "en"
                    ? `Signed in as staff: ${activeStaffName}`
                    : `Waxaad u gashay shaqaale ahaan: ${activeStaffName}`}
                </p>
                <button type="button" className="primary-btn" onClick={handleReturnToOwner}>
                  {lang === "en" ? "Return to Owner" : "Ku laabo milkiilaha"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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







