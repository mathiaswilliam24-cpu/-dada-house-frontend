"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, DollarSign, CreditCard, CheckCircle2 } from "lucide-react";

type Invoice = {
  id: string; invoiceNumber: string; status: string; subtotal: number; taxAmount: number;
  total: number; balanceDue: number; amountPaid: number; dueDate: string | null;
  paidAt: string | null; lineItems: Array<{ description: string; quantity: number; unitPrice: number; total: number }>;
  booking: { bookingNumber: string; property: { address: string } | null };
};

export default function PMInvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetch(`/api/pm/invoices/${id}`).then(r => r.json()).then(d => { setInvoice(d.invoice); setLoading(false); });
  }, [id]);

  async function pay() {
    setPaying(true);
    const res = await fetch(`/api/pm/invoices/${id}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else setPaying(false);
  }

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;
  if (!invoice) return <div className="p-6 text-gray-400">Invoice not found.</div>;

  const isPaid = invoice.status === "PAID";

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/pm-portal/invoices" className="text-gray-400 hover:text-gray-600 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2"><DollarSign size={18} className="text-orange-500" /> {invoice.invoiceNumber}</h1>
          <p className="text-sm text-gray-400">{invoice.booking.property?.address ?? invoice.booking.bookingNumber}</p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isPaid ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{invoice.status}</span>
      </div>

      {isPaid && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl p-4">
          <CheckCircle2 size={20} className="text-green-500" />
          <div>
            <p className="font-bold text-green-700">Payment received</p>
            {invoice.paidAt && <p className="text-sm text-green-600">Paid on {new Date(invoice.paidAt).toLocaleDateString()}</p>}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
        <div className="px-5 py-4 flex justify-between">
          <div>
            <p className="text-xs text-gray-400">Invoice Number</p>
            <p className="font-bold text-gray-800">{invoice.invoiceNumber}</p>
          </div>
          {invoice.dueDate && (
            <div className="text-right">
              <p className="text-xs text-gray-400">Due Date</p>
              <p className="font-bold text-gray-800">{new Date(invoice.dueDate).toLocaleDateString()}</p>
            </div>
          )}
        </div>
        <div className="px-5 py-4 space-y-2">
          <p className="text-xs font-bold text-gray-400">Line Items</p>
          {invoice.lineItems.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-gray-700">{item.description} × {item.quantity}</span>
              <span className="font-bold text-gray-800">${item.total.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="px-5 py-4 space-y-1">
          <div className="flex justify-between text-sm text-gray-500"><span>Subtotal</span><span>${invoice.subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-sm text-gray-500"><span>Tax</span><span>${invoice.taxAmount.toFixed(2)}</span></div>
          <div className="flex justify-between font-bold text-gray-800 pt-1 border-t border-gray-100"><span>Total</span><span>${invoice.total.toFixed(2)}</span></div>
          {invoice.amountPaid > 0 && <div className="flex justify-between text-sm text-green-600"><span>Amount Paid</span><span>−${invoice.amountPaid.toFixed(2)}</span></div>}
          <div className="flex justify-between font-black text-orange-500 text-lg pt-1"><span>Balance Due</span><span>${invoice.balanceDue.toFixed(2)}</span></div>
        </div>
      </div>

      {!isPaid && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <p className="text-sm text-gray-500 mb-4">Pay securely via Stripe. We accept all major credit cards.</p>
          <button onClick={pay} disabled={paying} className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black py-3 rounded-xl text-base">
            <CreditCard size={18} /> {paying ? "Redirecting to checkout…" : `Pay $${invoice.balanceDue.toFixed(2)}`}
          </button>
        </div>
      )}
    </div>
  );
}
