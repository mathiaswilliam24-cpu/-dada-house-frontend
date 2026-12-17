"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, DollarSign } from "lucide-react";

type Invoice = {
  id: string; invoiceNumber: string; status: string; subtotal: number; taxAmount: number;
  total: number; balanceDue: number; amountPaid: number; dueDate: string | null;
  paidAt: string | null; lineItems: Array<{ description: string; quantity: number; unitPrice: number; total: number }>;
};

export default function AdminWorkOrderInvoice() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/pm/work-orders/${id}/invoice`).then(r => r.json());
    setInvoice(r.invoice);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function generate() {
    setGenerating(true);
    await fetch(`/api/admin/pm/work-orders/${id}/invoice`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    await load();
    setGenerating(false);
  }

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/admin/pm/work-orders/${id}/report`} className="text-gray-400 hover:text-gray-600 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2"><DollarSign size={18} className="text-orange-500" /> Invoice</h1>
        </div>
        {invoice && (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${invoice.status === "PAID" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
            {invoice.status}
          </span>
        )}
      </div>

      {!invoice && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
          <FileText size={32} className="text-gray-200 mx-auto mb-2" />
          <p className="text-gray-500 mb-4">No invoice generated yet.</p>
          <button onClick={generate} disabled={generating} className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-5 py-2 rounded-lg text-sm">
            {generating ? "Generating…" : "Generate Invoice"}
          </button>
        </div>
      )}

      {invoice && (
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
          <div className="px-5 py-4">
            <div className="flex justify-between">
              <div>
                <p className="font-black text-gray-800">{invoice.invoiceNumber}</p>
                {invoice.dueDate && <p className="text-sm text-gray-400">Due {new Date(invoice.dueDate).toLocaleDateString()}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Total</p>
                <p className="font-black text-xl text-orange-500">${invoice.total.toFixed(2)}</p>
              </div>
            </div>
          </div>
          <div className="px-5 py-4 space-y-2">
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
            {invoice.amountPaid > 0 && <div className="flex justify-between text-sm text-green-600"><span>Paid</span><span>−${invoice.amountPaid.toFixed(2)}</span></div>}
            <div className="flex justify-between font-black text-orange-500"><span>Balance Due</span><span>${invoice.balanceDue.toFixed(2)}</span></div>
          </div>
          {invoice.paidAt && (
            <div className="px-5 py-3 bg-green-50 text-sm text-green-700 font-bold">
              ✓ Paid on {new Date(invoice.paidAt).toLocaleDateString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
