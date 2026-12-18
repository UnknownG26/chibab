"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { theme } from "../theme";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Order = {
  id: number;
  customer_name: string;
  phone: string;
  address: string | null;
  type: string;
  total: number;
  status: string;
  created_at: string;
};

const statusColors: Record<string, string> = {
  new: "#C0392B",
  preparing: "#D68910",
  ready: "#2E86C1",
  delivered: "#1E8449",
};

export default function AdminPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/admin/login");
        return;
      }
      loadOrders();
    });
  }, []);

  async function loadOrders() {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    setOrders(data ?? []);
    setLoading(false);
  }

  async function changeStatus(id: number, status: string) {
    await supabase.from("orders").update({ status }).eq("id", id);
    loadOrders();
  }

  return (
    <main style={{ background: theme.background, minHeight: "100vh", fontFamily: "system-ui, sans-serif", color: theme.text }}>
      <header style={{ background: theme.primary, color: "#fff", padding: "24px" }}>
        <h1 style={{ margin: 0, fontSize: "24px" }}>Orders</h1>
        <p style={{ margin: "4px 0 0", opacity: 0.85 }}>{orders.length} total</p>
      </header>

      <section style={{ maxWidth: "720px", margin: "0 auto", padding: "24px", display: "grid", gap: "14px" }}>
        {loading && <p>Loading orders...</p>}
        {!loading && orders.length === 0 && <p>No orders yet.</p>}

        {orders.map((o) => (
          <div
            key={o.id}
            style={{ background: theme.card, borderRadius: theme.radius, border: "1px solid " + theme.border, padding: "16px" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: "17px" }}>Order #{o.id}</strong>
              <span
                style={{
                  background: statusColors[o.status] ?? theme.muted,
                  color: "#fff",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  fontSize: "13px",
                  textTransform: "capitalize",
                }}
              >
                {o.status}
              </span>
            </div>

            <p style={{ margin: "8px 0 4px" }}>{o.customer_name} - {o.phone}</p>
            <p style={{ margin: "0 0 4px", color: theme.muted, fontSize: "14px", textTransform: "capitalize" }}>
              {o.type}
              {o.address ? ": " + o.address : ""}
            </p>
            <p style={{ margin: "0 0 12px", fontWeight: "bold" }}>Total: {o.total.toFixed(2)}</p>

            <select
              value={o.status}
              onChange={(e) => changeStatus(o.id, e.target.value)}
              style={{ padding: "10px", borderRadius: "10px", border: "1px solid " + theme.border, fontSize: "15px", width: "100%" }}
            >
              <option value="new">New</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
        ))}
      </section>
    </main>
  );
}