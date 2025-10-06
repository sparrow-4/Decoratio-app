import React, { useEffect, useState, useRef } from "react";

export default function BillingTemplate() {
  const [company, setCompany] = useState({
    name: "DECORATIO WEDDING DECOR",
    address: "Thirurangadi, Malappuram, Kerala",
    phone: "8113005983",
    email: "",
  });

  const [customer, setCustomer] = useState({ name: "SANHA", place: "Vengara", phone: "9846582980" });
  const [invoiceNo, setInvoiceNo] = useState(() => localStorage.getItem("invoiceNo") || "6586");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem("billing_items_v3");
    if (saved) return JSON.parse(saved);
    return [
      { id: 1, desc: "STAGE", qty: 1, price: 75400 },
      { id: 2, desc: "SFX WORK", qty: 1, price: 14000 },
    ];
  });
  const [taxPercent, setTaxPercent] = useState(0);
  const [terms, setTerms] = useState(() =>
    localStorage.getItem("billing_terms_v3") ||
      "By booking with Decoratio Wedding Décor, clients agree to our terms and conditions. A non‑refundable advance is required to confirm the booking, and the remaining payment must be cleared before the event. Any last‑minute changes may lead to extra charges. We are not responsible for delays or damages beyond our control. Photos/videos may be used for our portfolio unless informed otherwise in writing."
  );

  const printRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("billing_items_v3", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("invoiceNo", invoiceNo);
  }, [invoiceNo]);

  const addItem = () => {
    const id = items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1;
    setItems([...items, { id, desc: "", qty: 1, price: 0 }]);
  };

  const updateItem = (id, field, value) => {
    setItems(items.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const removeItem = (id) => setItems(items.filter((it) => it.id !== id));

  const formatCurrency = (num) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(num);

  const subtotal = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.price || 0), 0);
  const tax = (subtotal * Number(taxPercent || 0)) / 100;
  const total = subtotal + tax;

  const autoGenerateInvoiceNo = () => {
    const newNo = String(Number(invoiceNo) + 1).padStart(4, "0");
    setInvoiceNo(newNo);
  };

  const saveTemplate = () => {
    const payload = { company, customer, items, taxPercent, terms };
    localStorage.setItem("billing_template_v3", JSON.stringify(payload));
    alert("Template saved locally on this device.");
  };

  const loadTemplate = () => {
    const saved = localStorage.getItem("billing_template_v3");
    if (!saved) return alert("No saved template found.");
    try {
      const p = JSON.parse(saved);
      setCompany(p.company || company);
      setCustomer(p.customer || customer);
      setItems(p.items || items);
      setTaxPercent(p.taxPercent ?? taxPercent);
      setTerms(p.terms || terms);
      alert("Template loaded.");
    } catch (e) {
      alert("Failed to load template.");
    }
  };

  const clearSaved = () => {
    if (!confirm("Clear saved template and items?")) return;
    localStorage.removeItem("billing_template_v3");
    localStorage.removeItem("billing_items_v3");
    setItems([{ id: 1, desc: "", qty: 1, price: 0 }]);
    alert("Cleared.");
  };

  const printInvoice = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <style>{`
        @media print {
          body { -webkit-print-color-adjust: exact; }
          .no-print { display: none !important; }
          .print-card { box-shadow: none !important; border: none !important; }
        }
        .invoice-border { border: 2px dashed #e5e7eb; }
      `}</style>

      <div className="max-w-3xl mx-auto">
        {/* Controls */}
        <div className="no-print mb-4 flex flex-wrap gap-2">
          <button onClick={addItem} className="px-3 py-2 rounded bg-green-600 text-white">+ Add item</button>
          <button onClick={saveTemplate} className="px-3 py-2 rounded bg-blue-600 text-white">Save template</button>
          <button onClick={loadTemplate} className="px-3 py-2 rounded bg-indigo-600 text-white">Load template</button>
          <button onClick={clearSaved} className="px-3 py-2 rounded bg-yellow-500 text-white">Clear saved</button>
          <button onClick={autoGenerateInvoiceNo} className="px-3 py-2 rounded bg-gray-700 text-white">Next Invoice #</button>
          <button onClick={printInvoice} className="px-3 py-2 rounded bg-red-600 text-white ml-auto">Print / Save as PDF</button>
        </div>

        {/* Invoice Card */}
        <div ref={printRef} className="bg-white rounded-lg shadow print-card p-4 sm:p-6 invoice-border">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h2 className="font-bold text-xl">{company.name}</h2>
              <div className="text-sm text-gray-600 whitespace-pre-line">{company.address}</div>
              <div className="text-sm text-gray-600 mt-1">Phone: {company.phone} {company.email && `• ${company.email}`}</div>
            </div>

            <div className="text-right">
              <div className="text-xs text-gray-500">INVOICE</div>
              <div className="mt-1">
                <label className="text-xs text-gray-500">No.</label>
                <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="w-28 text-sm px-2 py-1 border rounded ml-2" />
              </div>
              <div className="mt-2">
                <label className="text-xs text-gray-500">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-36 text-sm px-2 py-1 border rounded ml-2" />
              </div>
            </div>
          </div>

          <hr className="my-4" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gray-500">Bill To</div>
              <input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className="w-full mt-1 px-2 py-1 border rounded text-sm" placeholder="Customer name" />
              <input value={customer.place} onChange={(e) => setCustomer({ ...customer, place: e.target.value })} className="w-full mt-2 px-2 py-1 border rounded text-sm" placeholder="Place" />
              <input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} className="w-full mt-2 px-2 py-1 border rounded text-sm" placeholder="Phone" />
            </div>

            <div>
              <div className="text-xs text-gray-500">Notes / Terms</div>
              <textarea value={terms} onChange={(e) => setTerms(e.target.value)} className="w-full mt-1 px-2 py-2 border rounded text-sm h-28" />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm table-auto">
              <thead>
                <tr className="text-left text-xs text-gray-600">
                  <th className="pb-2">#</th>
                  <th className="pb-2">PRODUCT / SERVICE</th>
                  <th className="pb-2">QTY</th>
                  <th className="pb-2">UNIT PRICE</th>
                  <th className="pb-2">TOTAL</th>
                  <th className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={it.id} className="align-top border-t">
                    <td className="py-2 w-6">{idx + 1}</td>
                    <td className="py-2">
                      <input className="w-full text-sm bg-transparent" value={it.desc} onChange={(e) => updateItem(it.id, "desc", e.target.value)} />
                    </td>
                    <td className="py-2 w-24">
                      <input type="number" min="0" className="w-full text-sm px-2 py-1 border rounded" value={it.qty} onChange={(e) => updateItem(it.id, "qty", Number(e.target.value))} />
                    </td>
                    <td className="py-2 w-36">
                      <input type="number" min="0" className="w-full text-sm px-2 py-1 border rounded" value={it.price} onChange={(e) => updateItem(it.id, "price", Number(e.target.value))} />
                    </td>
                    <td className="py-2 w-28">{formatCurrency(it.qty * it.price)}</td>
                    <td className="no-print py-2 w-20">
                      <button onClick={() => removeItem(it.id)} className="px-2 py-1 rounded bg-red-200 text-xs">Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="flex-1 text-sm">
              <button onClick={addItem} className="no-print px-3 py-2 rounded bg-green-600 text-white">+ Add another item</button>
            </div>

            <div className="w-full sm:w-64 bg-gray-50 p-3 rounded text-sm">
              <div className="flex justify-between">
                <div>Subtotal</div>
                <div>{formatCurrency(subtotal)}</div>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <input type="number" value={taxPercent} onChange={(e) => setTaxPercent(Number(e.target.value))} className="w-16 text-sm px-2 py-1 border rounded" />
                <div className="text-xs">% tax</div>
              </div>
              <div className="flex justify-between mt-3 font-semibold text-lg">
                <div>Total</div>
                <div>{formatCurrency(total)}</div>
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-600">
            <strong>Terms:</strong>
            <div className="whitespace-pre-line">{terms}</div>
          </div>

          <div className="mt-6 text-sm flex justify-between items-center">
            <div>
              <div>Prepared by: <strong>{company.name}</strong></div>
            </div>
            <div className="text-right">
              <div>Signature</div>
              <div className="mt-6 border-t w-40" />
            </div>
          </div>
        </div>

        <div className="no-print text-xs text-gray-500 mt-3">Tip: Use the <strong>Print / Save as PDF</strong> button and choose "Save as PDF" in the print dialog.</div>
      </div>
    </div>
  );
}
