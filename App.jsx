import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, AudioLines, Bell, Boxes, Check,
  ChevronDown, CircleHelp, Command, CreditCard, Globe2, LayoutDashboard,
  Mic, MicOff, Package, Plus, Search, Send, Settings, ShoppingBag,
  Sparkles, TrendingUp, Wallet, X
} from "lucide-react";

const starterProducts = [
  { id: 1, name: "Lavender Candle", sku: "VC-001", category: "Home fragrance", stock: 24, price: 450, cost: 210 },
  { id: 2, name: "Crochet Tote Bag", sku: "VC-002", category: "Handmade", stock: 8, price: 899, cost: 420 },
  { id: 3, name: "Rose Soap", sku: "VC-003", category: "Skincare", stock: 5, price: 180, cost: 75 },
  { id: 4, name: "Gift Hamper", sku: "VC-004", category: "Gifting", stock: 13, price: 1250, cost: 680 }
];
const starterOrders = [
  { id: "VB-1042", customer: "Ananya", item: "Crochet Tote Bag", qty: 1, total: 899, status: "Pending", date: "Today" },
  { id: "VB-1041", customer: "Maya", item: "Lavender Candle", qty: 2, total: 900, status: "Completed", date: "Yesterday" },
  { id: "VB-1040", customer: "Riya", item: "Gift Hamper", qty: 1, total: 1250, status: "Dispatched", date: "Yesterday" }
];
const starterTransactions = [
  { id: 1, type: "Income", label: "Order VB-1041", amount: 900, date: "Today" },
  { id: 2, type: "Expense", label: "Packaging supplies", amount: 250, date: "Today" },
  { id: 3, type: "Income", label: "Walk-in sale", amount: 450, date: "Yesterday" }
];

function readStore(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function App() {
  const [page, setPage] = useState("Overview");
  const [products, setProducts] = useState(() => readStore("vb-products", starterProducts));
  const [orders, setOrders] = useState(() => readStore("vb-orders", starterOrders));
  const [transactions, setTransactions] = useState(() => readStore("vb-transactions", starterTransactions));
  const [query, setQuery] = useState("");
  const [command, setCommand] = useState("");
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("Your business workspace is ready.");
  const [modal, setModal] = useState("");
  const [form, setForm] = useState({});
  const recognitionRef = useRef(null);
  const lowStock = products.filter(p => p.stock <= 8);
  const income = transactions.filter(t => t.type === "Income").reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === "Expense").reduce((s, t) => s + t.amount, 0);
  const pending = orders.filter(o => o.status === "Pending").length;

  useEffect(() => localStorage.setItem("vb-products", JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem("vb-orders", JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem("vb-transactions", JSON.stringify(transactions)), [transactions]);

  const filteredProducts = useMemo(() => products.filter(p =>
    `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  ), [products, query]);

  function notify(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4200);
  }

  function runCommand(raw) {
    const text = raw.trim();
    if (!text) return;
    const lower = text.toLowerCase();

    if (lower.includes("low stock") || lower.includes("stock running low")) {
      setPage("Inventory");
      notify(`Found ${lowStock.length} products with 8 or fewer units.`);
      return;
    }
    if (lower.includes("show sales") || lower.includes("sales summary")) {
      setPage("Overview");
      notify(`Recorded income is ${money(income)} and expenses are ${money(expenses)}.`);
      return;
    }
    const addMatch = lower.match(/add\s+(\d+)\s+(.+?)\s+to stock/);
    if (addMatch) {
      const qty = Number(addMatch[1]);
      const name = addMatch[2].trim();
      const found = products.find(p => p.name.toLowerCase().includes(name));
      if (!found) return notify(`I couldn't find "${name}". Try the exact product name.`);
      setProducts(items => items.map(p => p.id === found.id ? { ...p, stock: p.stock + qty } : p));
      notify(`Added ${qty} units to ${found.name}.`);
      return;
    }
    const expenseMatch = lower.match(/(?:record )?expense\s+(\d+(?:\.\d+)?)\s+for\s+(.+)/);
    if (expenseMatch) {
      const item = { id: Date.now(), type: "Expense", label: expenseMatch[2], amount: Number(expenseMatch[1]), date: "Today" };
      setTransactions(items => [item, ...items]);
      notify(`Recorded ${money(item.amount)} for ${item.label}.`);
      return;
    }
    const orderMatch = lower.match(/create an order for\s+(\d+)\s+(.+)/);
    if (orderMatch) {
      const qty = Number(orderMatch[1]);
      const name = orderMatch[2].trim();
      const product = products.find(p => p.name.toLowerCase().includes(name));
      if (!product) return notify(`I couldn't find "${name}" in inventory.`);
      if (product.stock < qty) return notify(`Only ${product.stock} units of ${product.name} are available.`);
      const order = {
        id: `VB-${Math.floor(1000 + Math.random() * 8999)}`,
        customer: "Voice order", item: product.name, qty,
        total: product.price * qty, status: "Pending", date: "Today"
      };
      setOrders(items => [order, ...items]);
      setProducts(items => items.map(p => p.id === product.id ? { ...p, stock: p.stock - qty } : p));
      setTransactions(items => [{ id: Date.now(), type: "Income", label: `Order ${order.id}`, amount: order.total, date: "Today" }, ...items]);
      notify(`Created ${order.id} for ${qty} ${product.name}.`);
      setPage("Orders");
      return;
    }
    if (lower.includes("help") || lower.includes("what can you do")) {
      notify("Try: add 5 candles to stock, create an order for 2 lavender candles, record expense 250 for packaging, show low stock, or show sales.");
      return;
    }
    notify("I didn't recognise that yet. Try a command from the examples below.");
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      notify("Voice recognition isn't available in this browser. You can type the same command instead.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      notify("Microphone recognition stopped. Check browser microphone permission or type your command.");
    };
    recognition.onresult = event => {
      const spoken = event.results[0][0].transcript;
      setCommand(spoken);
      runCommand(spoken);
    };
    recognitionRef.current = recognition;
    recognition.start();
  }

  function addProduct(event) {
    event.preventDefault();
    const product = {
      id: Date.now(), name: form.name, sku: form.sku || `VB-${Date.now().toString().slice(-4)}`,
      category: form.category || "General", stock: Number(form.stock) || 0,
      price: Number(form.price) || 0, cost: Number(form.cost) || 0
    };
    setProducts(items => [product, ...items]);
    setForm({});
    setModal("");
    notify(`${product.name} added to inventory.`);
  }

  function addExpense(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount <= 0) return notify("Enter an amount greater than zero.");
    setTransactions(items => [{
      id: Date.now(), type: "Expense", label: form.label || "Business expense",
      amount, date: "Today"
    }, ...items]);
    setForm({});
    setModal("");
    notify("Expense saved.");
  }

  function updateOrder(id, status) {
    setOrders(items => items.map(o => o.id === id ? { ...o, status } : o));
    notify(`${id} marked ${status.toLowerCase()}.`);
  }

  const navItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Inventory", icon: Boxes },
    { label: "Orders", icon: ShoppingBag },
    { label: "Accounts", icon: Wallet }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><AudioLines size={22}/></div><span>vox<span className="brand-light">biz</span></span></div>
        <div className="workspace"><div className="workspace-avatar">S</div><div><strong>Studio & Co.</strong><small>Business workspace</small></div><ChevronDown size={15}/></div>
        <div className="nav-label">WORKSPACE</div>
        <nav>{navItems.map(item => <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => setPage(item.label)}><item.icon size={18}/>{item.label}</button>)}</nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => notify("Settings are part of the next prototype milestone.")}><Settings size={18}/>Settings</button>
          <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Ask VoxBiz to help manage your day.</p><button onClick={() => { setCommand("help"); runCommand("help"); }}>See voice commands <ArrowUpRight size={13}/></button></div>
          <div className="profile"><div className="profile-avatar">K</div><div><strong>Keerthana</strong><small>Owner account</small></div><ChevronDown size={15}/></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div>
          <div className="top-actions"><div className="language"><Globe2 size={15}/> English <ChevronDown size={13}/></div><button className="icon-button" aria-label="Notifications" onClick={() => notify("You're all caught up.")}><Bell size={18}/></button><div className="top-avatar">K</div></div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={13}/> YOUR BUSINESS, AT YOUR VOICE</div><h1>{page === "Overview" ? "Good evening, Keerthana" : page}</h1><p>{page === "Overview" ? "Here's what's happening with your business today." : `Manage your ${page.toLowerCase()} in one simple workspace.`}</p></div>
            <button className="primary-button" onClick={() => { setForm({}); setModal(page === "Inventory" ? "product" : "expense"); }}><Plus size={17}/>{page === "Inventory" ? "Add product" : "Add transaction"}</button>
          </section>

          <section className="voice-panel">
            <div className="voice-copy"><div className="voice-kicker"><span className={`live-dot ${listening ? "pulse" : ""}`}></span> VOXBIZ VOICE ASSISTANT</div><h2>What would you like to get done?</h2><p>Speak naturally. I'll help take care of the busywork.</p><div className="voice-examples"><span>Try saying</span><button onClick={() => { setCommand("Add 5 Rose Soap to stock"); runCommand("Add 5 Rose Soap to stock"); }}>“Add 5 Rose Soap to stock”</button><button onClick={() => { setCommand("Show low stock"); runCommand("Show low stock"); }}>“Show low stock”</button></div></div>
            <button className={`mic-button ${listening ? "recording" : ""}`} onClick={listening ? () => recognitionRef.current?.stop() : startVoice} aria-label={listening ? "Stop listening" : "Start voice command"}>{listening ? <MicOff size={25}/> : <Mic size={25}/>}<span>{listening ? "Listening…" : "Tap to speak"}</span></button>
            <div className="voice-orb orb-one"></div><div className="voice-orb orb-two"></div>
          </section>

          <form className="command-bar" onSubmit={e => { e.preventDefault(); runCommand(command); }}>
            <Command size={17}/><input value={command} onChange={e => setCommand(e.target.value)} placeholder="Or type a command… e.g. Record expense 250 for packaging"/><button type="submit"><Send size={16}/><span>Run command</span></button>
          </form>
          {notice && <div className="notice"><Check size={15}/>{notice}<button onClick={() => setNotice("")}><X size={14}/></button></div>}

          {page === "Overview" && <Overview income={income} expenses={expenses} pending={pending} lowStock={lowStock} orders={orders} transactions={transactions} setPage={setPage}/>}
          {page === "Inventory" && <Inventory products={filteredProducts} query={query} setQuery={setQuery} setProducts={setProducts}/>}
          {page === "Orders" && <Orders orders={orders} updateOrder={updateOrder}/>}
          {page === "Accounts" && <Accounts transactions={transactions} income={income} expenses={expenses} onAdd={() => { setForm({}); setModal("expense"); }}/>}
          <footer><span>VoxBiz prototype · Built for small businesses everywhere</span><span>Local demo data <span className="footer-dot"></span> Autosaved in this browser</span></footer>
        </div>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal("")}><div className="modal"><div className="modal-head"><div><span className="eyebrow">QUICK ACTION</span><h2>{modal === "product" ? "Add a product" : "Record an expense"}</h2></div><button className="icon-button" onClick={() => setModal("")}><X size={18}/></button></div>
        <form onSubmit={modal === "product" ? addProduct : addExpense}>
          {modal === "product" ? <><label>Product name<input required value={form.name || ""} onChange={e => setForm({...form, name:e.target.value})} placeholder="e.g. Handmade soap"/></label><div className="form-grid"><label>SKU<input value={form.sku || ""} onChange={e => setForm({...form, sku:e.target.value})} placeholder="Optional"/></label><label>Category<input value={form.category || ""} onChange={e => setForm({...form, category:e.target.value})} placeholder="e.g. Handmade"/></label><label>Opening stock<input type="number" min="0" required value={form.stock ?? ""} onChange={e => setForm({...form, stock:e.target.value})}/></label><label>Selling price (₹)<input type="number" min="0" required value={form.price ?? ""} onChange={e => setForm({...form, price:e.target.value})}/></label><label>Unit cost (₹)<input type="number" min="0" value={form.cost ?? ""} onChange={e => setForm({...form, cost:e.target.value})}/></label></div></> : <><label>Expense description<input required value={form.label || ""} onChange={e => setForm({...form, label:e.target.value})} placeholder="e.g. Packaging supplies"/></label><label>Amount (₹)<input type="number" min="1" required value={form.amount || ""} onChange={e => setForm({...form, amount:e.target.value})} placeholder="0"/></label></>}
          <button className="primary-button modal-submit" type="submit"><Check size={16}/>Save</button>
        </form>
      </div></div>}
    </div>
  );
}

function Overview({ income, expenses, pending, lowStock, orders, transactions, setPage }) {
  const stats = [
    { label: "Recorded income", value: money(income), change: "From saved transactions", icon: TrendingUp, tone: "green" },
    { label: "Recorded expenses", value: money(expenses), change: "Keep an eye on spending", icon: CreditCard, tone: "orange" },
    { label: "Pending orders", value: pending, change: "Need your attention", icon: ShoppingBag, tone: "purple" },
    { label: "Low-stock products", value: lowStock.length, change: "8 units or fewer", icon: Package, tone: "blue" }
  ];
  return <div className="page-section">
    <div className="section-heading"><div><h2>Your business at a glance</h2><p>A simple snapshot of your recorded activity.</p></div><span className="date-chip"><Activity size={14}/> Live workspace</span></div>
    <div className="stats-grid">{stats.map(s => <div className="stat-card" key={s.label}><div className={`stat-icon ${s.tone}`}><s.icon size={19}/></div><span className="stat-label">{s.label}</span><strong className="stat-value">{s.value}</strong><small>{s.change}</small></div>)}</div>
    <div className="overview-grid">
      <div className="panel"><div className="panel-head"><div><h3>Recent orders</h3><p>Keep track of what customers are waiting for.</p></div><button className="text-button" onClick={() => setPage("Orders")}>View all <ArrowUpRight size={14}/></button></div><div className="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEM</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{orders.slice(0,4).map(o => <tr key={o.id}><td className="strong-cell">{o.id}</td><td>{o.customer}</td><td>{o.item}</td><td>{money(o.total)}</td><td><Status value={o.status}/></td></tr>)}</tbody></table></div></div>
      <div className="panel"><div className="panel-head"><div><h3>Stock to watch</h3><p>Products that may need replenishing.</p></div><button className="text-button" onClick={() => setPage("Inventory")}>Inventory <ArrowUpRight size={14}/></button></div><div className="stock-list">{lowStock.length ? lowStock.map(p => <div className="stock-item" key={p.id}><div className="product-mini">{p.name.slice(0,1)}</div><div className="stock-info"><strong>{p.name}</strong><small>{p.sku}</small></div><span className="stock-count">{p.stock} left</span></div>) : <p className="empty-state">Everything is comfortably stocked.</p>}</div></div>
    </div>
    <div className="panel transaction-panel"><div className="panel-head"><div><h3>Recent transactions</h3><p>Your latest recorded income and expenses.</p></div><button className="text-button" onClick={() => setPage("Accounts")}>Accounts <ArrowUpRight size={14}/></button></div><div className="transaction-list">{transactions.slice(0,4).map(t => <div className="transaction-row" key={t.id}><div className={`transaction-icon ${t.type.toLowerCase()}`}>{t.type === "Income" ? <ArrowDownRight size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.label}</strong><small>{t.date} · {t.type}</small></div><strong className={t.type === "Income" ? "positive" : "negative"}>{t.type === "Income" ? "+" : "-"}{money(t.amount)}</strong></div>)}</div></div>
  </div>;
}

function Status({ value }) {
  return <span className={`status status-${value.toLowerCase()}`}>{value}</span>;
}

function Inventory({ products, query, setQuery, setProducts }) {
  return <div className="page-section">
    <div className="section-heading"><div><h2>Product inventory</h2><p>Know what you have, what is moving and what needs a refill.</p></div><div className="date-chip"><Boxes size={14}/>{products.length} products shown</div></div>
    <div className="panel"><div className="inventory-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products, SKU or category"/></div><span className="muted">Low stock is highlighted</span></div><div className="table-wrap"><table><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>SELLING PRICE</th><th>UNIT COST</th><th>AVAILABLE</th><th>QUICK UPDATE</th></tr></thead><tbody>{products.map(p => <tr key={p.id}><td className="strong-cell">{p.name}</td><td>{p.sku}</td><td>{p.category}</td><td>{money(p.price)}</td><td>{money(p.cost)}</td><td><span className={p.stock <= 8 ? "stock-low" : "stock-ok"}>{p.stock} units</span></td><td><div className="quantity-actions"><button aria-label="Decrease stock" onClick={() => setProducts(items => items.map(x => x.id === p.id ? {...x, stock:Math.max(0,x.stock-1)} : x))}>−</button><button aria-label="Increase stock" onClick={() => setProducts(items => items.map(x => x.id === p.id ? {...x, stock:x.stock+1} : x))}>+</button></div></td></tr>)}</tbody></table>{!products.length && <p className="empty-state">No products match your search.</p>}</div></div>
  </div>;
}

function Orders({ orders, updateOrder }) {
  return <div className="page-section"><div className="section-heading"><div><h2>Customer orders</h2><p>Follow every order from received to dispatched.</p></div><div className="date-chip"><ShoppingBag size={14}/>{orders.length} total orders</div></div><div className="panel"><div className="table-wrap"><table><thead><tr><th>ORDER ID</th><th>CUSTOMER</th><th>PRODUCT</th><th>QTY</th><th>TOTAL</th><th>STATUS</th><th>NEXT STEP</th></tr></thead><tbody>{orders.map(o => <tr key={o.id}><td className="strong-cell">{o.id}</td><td>{o.customer}</td><td>{o.item}</td><td>{o.qty}</td><td>{money(o.total)}</td><td><Status value={o.status}/></td><td>{o.status !== "Completed" && <select className="status-select" value={o.status} onChange={e => updateOrder(o.id,e.target.value)}><option>Pending</option><option>Dispatched</option><option>Completed</option></select>}</td></tr>)}</tbody></table>{!orders.length && <p className="empty-state">No orders yet. Your new orders will appear here.</p>}</div></div></div>;
}

function Accounts({ transactions, income, expenses, onAdd }) {
  return <div className="page-section"><div className="section-heading"><div><h2>Accounts overview</h2><p>A lightweight view of the money you have recorded.</p></div><button className="primary-button" onClick={onAdd}><Plus size={16}/>Record expense</button></div><div className="stats-grid two-stats"><div className="stat-card"><div className="stat-icon green"><ArrowDownRight size={19}/></div><span className="stat-label">Total recorded income</span><strong className="stat-value">{money(income)}</strong></div><div className="stat-card"><div className="stat-icon orange"><ArrowUpRight size={19}/></div><span className="stat-label">Total recorded expenses</span><strong className="stat-value">{money(expenses)}</strong></div></div><div className="panel"><div className="panel-head"><div><h3>All transactions</h3><p>Local demo ledger, newest first.</p></div></div><div className="transaction-list">{transactions.map(t => <div className="transaction-row" key={t.id}><div className={`transaction-icon ${t.type.toLowerCase()}`}>{t.type === "Income" ? <ArrowDownRight size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.label}</strong><small>{t.date} · {t.type}</small></div><strong className={t.type === "Income" ? "positive" : "negative"}>{t.type === "Income" ? "+" : "-"}{money(t.amount)}</strong></div>)}</div></div><p className="disclaimer">Prototype note: these are recorded cash movements, not audited financial statements or tax calculations.</p></div>;
}

export default App;
