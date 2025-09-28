import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import './App.css';

function formatPrice(p) {
  return `${p.toFixed(2)} $`;
}

function ProductGrid({ products, addToCart }) {
  return (
    <div className="product-grid">
      {products.map((p) => (
        <div key={p.id} className="card product">
          <img src={p.img} alt={p.name} />
          <div className="product-title">{p.name}</div>
          <div className="muted">{p.desc}</div>
          <div className="product-footer">
            <div className="price">{formatPrice(p.price)}</div>
            <div className="actions">
              <button onClick={() => addToCart(p, 1)} className="btn-primary">Savatga qo'sh</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem("maktab_cart");
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  });
  const [orders, setOrders] = useState([]);
  const [checkoutForm, setCheckoutForm] = useState({ name: "", phone: "", location: "" });
  const [orderSummary, setOrderSummary] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        const res = await fetch("https://68d545a3e29051d1c0adf443.mockapi.io/mahsulotlar");
        const data = await res.json();
        setProducts(data);
      } catch (err) {
        console.error("Mahsulotlarni olishda xatolik:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem("maktab_cart", JSON.stringify(cart));
  }, [cart]);

  function addToCart(product, qty = 1) {
    setCart((c) => {
      const existing = c[product.id] || { ...product, qty: 0 };
      const newQty = Math.min(product.stock || 99, existing.qty + qty);
      return { ...c, [product.id]: { ...existing, qty: newQty } };
    });
  }

  function cartTotals() {
    const items = Object.values(cart);
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    const count = items.reduce((s, it) => s + it.qty, 0);
    return { subtotal, count };
  }

  function handleCheckoutSubmit(e) {
    e.preventDefault();
    const totals = cartTotals();
    if (totals.count === 0) return alert("Savatcha bo'sh");

    const order = {
      id: Date.now(),
      total: totals.subtotal,
      items: Object.values(cart),
      info: checkoutForm,
    };

    setOrders((o) => [...o, order]);
    setCart({});
    setCheckoutForm({ name: "", phone: "", location: "" });
    setOrderSummary(order);
  }

  function AdminPanel() {
    const [newProduct, setNewProduct] = useState({ name: "", price: "", category: "", desc: "", img: "" });

    async function addProduct(e) {
      e.preventDefault();
      try {
        const newItem = {
          ...newProduct,
          price: parseFloat(newProduct.price),
          stock: 50,
        };

        // 🔹 API ga POST qilish
        const res = await fetch("https://68d545a3e29051d1c0adf443.mockapi.io/mahsulotlar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newItem),
        });

        if (!res.ok) throw new Error("API ga qo‘shishda xatolik");

        const saved = await res.json();

        // 🔹 Frontendga qo‘shish
        setProducts((p) => [...p, saved]);

        // 🔹 Formani tozalash
        setNewProduct({ name: "", price: "", category: "", desc: "", img: "" });

      } catch (err) {
        console.error("Mahsulot qo‘shishda xatolik:", err);
        alert("Mahsulot qo‘shishda muammo bo‘ldi!");
      }
    }

    return (
      <div className="container">
        <h2>Admin Panel</h2>
        <h3>Zakazlar</h3>
        {orders.length === 0 && <div className="muted">Zakazlar yo'q</div>}
        {orders.map((o) => (
          <div key={o.id} className="card">
            <div><b>ID:</b> {o.id}</div>
            <div><b>Ism:</b> {o.info.name}, <b>Tel:</b> {o.info.phone}, <b>Manzil:</b> {o.info.location}</div>
            <div><b>Jami:</b> {formatPrice(o.total)}</div>
          </div>
        ))}

        <h3>Mahsulot qo'shish</h3>
        <form onSubmit={addProduct} className="card form">
          <input placeholder="Nomi" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
          <input placeholder="Narxi" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} />
          <input placeholder="Kategoriya" value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} />
          <input placeholder="Rasm URL" value={newProduct.img} onChange={(e) => setNewProduct({ ...newProduct, img: e.target.value })} />
          <textarea placeholder="Tavsif" value={newProduct.desc} onChange={(e) => setNewProduct({ ...newProduct, desc: e.target.value })} />
          <button className="btn-primary">Qo'shish</button>
        </form>
      </div>
    );
  }

  function CartPage() {
    const totals = cartTotals();
    return (
      <div className="container">
        <h2>Savatcha</h2>
        {Object.values(cart).length === 0 && <div className="muted">Savatcha bo'sh</div>}
        {Object.values(cart).map((it) => (
          <div key={it.id} className="cart-item">
            <img src={it.img} alt="" />
            <div>{it.name} x {it.qty} — {formatPrice(it.price * it.qty)}</div>
          </div>
        ))}
        <div className="total">Jami: {formatPrice(totals.subtotal)}</div>

        <h3>Ma'lumotlaringizni kiriting</h3>
        <form onSubmit={handleCheckoutSubmit} className="card form">
          <input
            placeholder="Ismingiz"
            required
            value={checkoutForm.name}
            onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
          />
          <input
            placeholder="Telefon raqam"
            required
            value={checkoutForm.phone}
            onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })}
          />
          <input
            placeholder="Manzil"
            required
            value={checkoutForm.location}
            onChange={(e) => setCheckoutForm({ ...checkoutForm, location: e.target.value })}
          />
          <button className="btn-primary">To'lov</button>
        </form>

        {orderSummary && (
          <div className="card success">
            <h3>✅ Buyurtma qabul qilindi!</h3>
            <p>Buyurtmangiz 40 daqiqada yetkazib beriladi.</p>
            <p><b>👤 Ism:</b> {orderSummary.info.name}</p>
            <p><b>📞 Telefon:</b> {orderSummary.info.phone}</p>
            <p><b>📍 Manzil:</b> {orderSummary.info.location}</p>
            <p><b>💵 Jami:</b> {formatPrice(orderSummary.total)}</p>
          </div>
        )}
      </div>
    );
  }

  const categories = ["all", ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === "all" || p.category === category;
    return matchSearch && matchCategory;
  });

  const previewProducts = products.slice(0, 10);
  const clothes = products.filter((p) => p.category === "Kiyim");

  return (
    <Router>
      <header>
        <div className="container header-inner">
          <div className="brand">
            <div className="logo">MD</div>
            <div>
              <div className="site-title">Maktab-Dokon</div>
              <div className="site-subtitle muted">Maktab uchun kerakli barcha buyumlar</div>
            </div>
          </div>
          <nav className="controls">
            <Link to="/">Bosh sahifa</Link>
            <Link to="/mahsulotlar">Mahsulotlar</Link>
            <Link to="/kiyimlar">Kiyimlar</Link>
            <Link to="/cart">Savatcha ({cartTotals().count})</Link>
            <Link to="/admin">Admin</Link>
          </nav>
        </div>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            loading ? (
              <div className="loading">⏳ Yuklanmoqda...</div>
            ) : (
              <div className="container">
                <h2>Bosh sahifa</h2>
                <ProductGrid products={previewProducts} addToCart={addToCart} />
              </div>
            )
          }
        />
        <Route
          path="/mahsulotlar"
          element={
            loading ? (
              <div className="loading">⏳ Yuklanmoqda...</div>
            ) : (
              <div className="container">
                <h2>Barcha mahsulotlar</h2>
                <div className="filter-bar card">
                  <input
                    type="text"
                    placeholder="Qidirish..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c === "all" ? "Barchasi" : c}
                      </option>
                    ))}
                  </select>
                </div>
                <ProductGrid products={filteredProducts} addToCart={addToCart} />
              </div>
            )
          }
        />
        <Route
          path="/kiyimlar"
          element={
            loading ? (
              <div className="loading">⏳ Yuklanmoqda...</div>
            ) : (
              <div className="container">
                <h2>Kiyimlar</h2>
                <ProductGrid products={clothes} addToCart={addToCart} />
              </div>
            )
          }
        />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    </Router>
  );
}
