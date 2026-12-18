import { Resend } from "resend";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  const order = await request.json();

  const itemsText = order.items
    .map((i: { name: string; quantity: number; price: number }) =>
      i.name + " x " + i.quantity + " = " + (i.price * i.quantity).toFixed(2)
    )
    .join("\n");

  const result = await resend.emails.send({
    from: "Orders <onboarding@resend.dev>",
    to: "galmarcal15@gmail.com",
    subject: "New order from " + order.customer_name,
    text:
      "Customer: " + order.customer_name + "\n" +
      "Phone: " + order.phone + "\n" +
      "Type: " + order.type + "\n" +
      (order.address ? "Address: " + order.address + "\n" : "") +
      "Payment: cash\n\n" +
      "Items:\n" + itemsText + "\n\n" +
      "Total: " + order.total.toFixed(2),
  });

  console.log("Resend result:", JSON.stringify(result));

  return NextResponse.json({ ok: true, result });
}