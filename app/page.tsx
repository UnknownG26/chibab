"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { theme } from "./theme";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Dish = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  photo_url: string | null;
  available: boolean;
};

type CartItem = { id: number; name: string; price: number; quantity: number };

export default function Home() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [menuError, setMenuError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadMenu() {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("available", true)
        .order("id", { ascending: true });

      if (error) {
        setMenuError("Could not load the menu: " + error.message);
      } else {
        setDishes(data ?? []);
      }
      setLoading(false);
    }

    loadMenu();

    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  function addToCart(dish: Dish) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) => (i.id === dish.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { id: dish.id, name: dish.name, price: dish.price, quantity: 1 }];
    });
  }

  function changeQty(id: number, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);

  async function placeOrder() {
    if (cart.length === 0) return setMessage("Your cart is empty.");
    if (!name || !phone) return setMessage("Please enter your name and phone number.");
    if (type === "delivery" && !address) return setMessage("Please enter a delivery address.");

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        customer_name: name,
        phone,
        address: type === "delivery" ? address : null,
        type,
        total,
        status: "new",
        payment: "cash",
      })
      .select()
      .single();

    if (error || !order) return setMessage("Sorry, the order could not be placed.");

    await supabase.from("order_items").insert(
      cart.map((i) => ({
        order_id: order.id,
        menu_item_id: i.id,
        quantity: i.quantity,
        unit_price: i.price,
      }))
    );

    await fetch("/api/send-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: name,
        phone,
        type,
        address: type === "delivery" ? address : null,
        total,
        items: cart,
      }),
    });

    setCart([]);
    localStorage.removeItem("cart");
    setShowCheckout(false);
    setMessage("Thank you! Your order has been placed. Pay in cash on pickup or delivery.");
  }

  return (
    <main style={{ background: theme.background, minHeight: "100vh", paddingBottom: "100px", fontFamily: "system-ui, sans-serif", color: theme.text }}>
      <header style={{ background: theme.primary, color: "#fff", padding: "32px 24px" }}>
        <h1 style={{ margin: 0, fontSize: "28px" }}>Our Menu</h1>
        <p style={{ margin: "6px 0 0", opacity: 0.85 }}>Order online, pay in cash</p>
      </header>

      {loading && <p style={{ padding: "24px" }}>Loading menu...</p>}
      {menuError && <p style={{ padding: "24px", color: "red" }}>{menuError}</p>}
      {!loading && !menuError && dishes.length === 0 && (
        <p style={{ padding: "24px" }}>No dishes are available right now.</p>
      )}

      <section style={{ maxWidth: "960px", margin: "0 auto", padding: "24px", display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {dishes.map((dish) => (
          <div key={dish.id} style={{ background: theme.card, borderRadius: theme.radius, overflow: "hidden", border: "1px solid " + theme.border }}>
            {dish.photo_url && (
              <img src={dish.photo_url} alt={dish.name} style={{ width: "100%", height: "160px", objectFit: "cover" }} />
            )}
            <div style={{ padding: "16px" }}>
              <h2 style={{ margin: "0 0 4px", fontSize: "18px" }}>{dish.name}</h2>
              <p style={{ margin: "0 0 12px", color: theme.muted, fontSize: "14px" }}>{dish.description}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{dish.price.toFixed(2)}</strong>
                <button
                  onClick={() => addToCart(dish)}
                  style={{ background: theme.primary, color: "#fff", border: "none", borderRadius: "999px", padding: "8px 16px", cursor: "pointer" }}
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>

      {message && <p style={{ maxWidth: "960px", margin: "0 auto", padding: "0 24px", color: theme.primary }}>{message}</p>}

      {count > 0 && !showCheckout && (
        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: theme.primary, color: "#fff", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{count} item{count > 1 ? "s" : ""} - {total.toFixed(2)}</span>
          <button
            onClick={() => setShowCheckout(true)}
            style={{ background: "#fff", color: theme.primary, border: "none", borderRadius: "999px", padding: "10px 20px", fontWeight: "bold", cursor: "pointer" }}
          >
            View cart
          </button>
        </div>
      )}

      {showCheckout && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ background: theme.card, width: "100%", maxWidth: "560px", borderRadius: "20px 20px 0 0", padding: "24px", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>Your Cart</h2>
              <button onClick={() => setShowCheckout(false)} style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer" }}>X</button>
            </div>

            {cart.length === 0 && <p>Your cart is empty.</p>}
            {cart.map((i) => (
              <div key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid " + theme.border }}>
                <span>{i.name}</span>
                <span>
                  <button onClick={() => changeQty(i.id, -1)} style={{ marginRight: "8px" }}>-</button>
                  {i.quantity}
                  <button onClick={() => changeQty(i.id, 1)} style={{ marginLeft: "8px" }}>+</button>
                  <span style={{ marginLeft: "12px" }}>{(i.price * i.quantity).toFixed(2)}</span>
                </span>
              </div>
            ))}
            <p style={{ fontWeight: "bold", fontSize: "18px" }}>Total: {total.toFixed(2)}</p>

            <h3>Your Details</h3>
            <input style={inputStyle} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input style={inputStyle} placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <select style={inputStyle} value={type} onChange={(e) => setType(e.target.value as "pickup" | "delivery")}>
              <option value="pickup">Pickup</option>
              <option value="delivery">Delivery</option>
            </select>
            {type === "delivery" && (
              <input style={inputStyle} placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
            )}
            <p style={{ color: theme.muted }}>Payment: cash on pickup or delivery</p>
            <button
              onClick={placeOrder}
              style={{ width: "100%", background: theme.primary, color: "#fff", border: "none", borderRadius: "999px", padding: "14px", fontSize: "16px", cursor: "pointer" }}
            >
              Place order
            </button>
            {message && <p style={{ color: theme.primary }}>{message}</p>}
          </div>
        </div>
      )}
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "12px",
  margin: "8px 0",
  borderRadius: "12px",
  border: "1px solid #EADFD3",
  fontSize: "16px",
};