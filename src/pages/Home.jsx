import React, { useEffect, useState } from "react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";

const STORAGE_KEY = "decoratio_invoice_data_v1";
const HISTORY_KEY = "decoratio_invoice_history_v1";

const Home = () => {
  // Load saved draft
  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.error("Failed to parse draft:", err);
      return null;
    }
  };

  const draft = loadDraft();

  // -------------------- State --------------------
  const [invoiceNo, setInvoiceNo] = useState(draft?.invoiceNo ?? 787);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [company, setCompany] = useState(
    draft?.company || {
      name: "Decoratio wedding.decor",
      phone: "9895578840",
      address: "Thirurangadi, Malappuram",
    }
  );
  const [customer, setCustomer] = useState(
    draft?.customer || { name: "", place: "", phone: "" }
  );
  const [items, setItems] = useState(draft?.items || [{ desc: "Stage", qty: 1, price: 50000 }]);
  const [advanceAmount, setAdvanceAmount] = useState(draft?.advanceAmount ?? 0);
  const [terms, setTerms] = useState(
    draft?.terms ||
      "By booking with Decoratio Wedding Décor, Thirurangadi, Malappuram, Kerala, clients agree to our terms and conditions. A non-refundable advance is required to confirm the booking, and the remaining payment must be cleared before the event. Any last-minute changes or additional requests may lead to extra charges. We are not responsible for delays or damages caused by factors beyond our control. Photos or videos of the décor may be used for our portfolio unless informed otherwise in writing."
  );
  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleString("en-US", {
      timeZone: "Asia/Kolkata",
      hour12: true,
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
  const [showPreview, setShowPreview] = useState(false);
  const [pdfDataUrl, setPdfDataUrl] = useState("");
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (err) {
      console.error("Failed to parse history", err);
      return [];
    }
  });

  const isMobile = Capacitor.isNativePlatform() || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  // -------------------- Live Time --------------------
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleString("en-US", {
          timeZone: "Asia/Kolkata",
          hour12: true,
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // -------------------- Auto-save draft --------------------
  useEffect(() => {
    const data = {
      invoiceNo,
      company,
      customer,
      items,
      advanceAmount,
      terms,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error("Failed to save draft:", err);
    }
  }, [invoiceNo, company, customer, items, advanceAmount, terms]);

  // -------------------- Helpers --------------------
  const subtotal = items.reduce((t, it) => t + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const total = subtotal - (Number(advanceAmount) || 0);
  const formatCurrency = (v) => `₹${Math.round(v).toLocaleString("en-IN")}`;

  // Simple toast notification
  const showNotification = (message, bg = "#235347") => {
    console.log("Notification:", message);
    const note = document.createElement("div");
    note.innerHTML = message;
    note.style.position = "fixed";
    note.style.bottom = "28px";
    note.style.left = "50%";
    note.style.transform = "translateX(-50%)";
    note.style.background = bg;
    note.style.color = "#fff";
    note.style.padding = "10px 16px";
    note.style.borderRadius = "8px";
    note.style.boxShadow = "0 6px 18px rgba(0,0,0,0.25)";
    note.style.zIndex = 99999;
    note.style.fontFamily = "sans-serif";
    note.style.fontSize = "14px";
    document.body.appendChild(note);
    setTimeout(() => {
      try {
        note.remove();
      } catch (e) {}
    }, 5000);
  };

  // -------------------- PDF Generation --------------------
  const generatePDF = (invoiceData) => {
    console.log("Generating PDF for invoice:", invoiceData.invoiceNo);
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      doc.setFont("helvetica", "normal");

      // Light Gray Background
      doc.setFillColor(240, 240, 240);
      doc.rect(0, 0, 210, 297, "F");

      // Black Header
      doc.setFillColor(0, 0, 0);
      doc.rect(0, 0, 210, 45, "F");

      // Logo (if available in public folder)
      try {
        const logoUrl = "/logo.png";
        doc.addImage(logoUrl, "PNG", 60, -8, 80, 50);
      } catch (err) {
        console.warn("Logo not found, skipping:", err);
      }

      // White Content Box
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(15, 50, 180, 240, 3, 3, "F");

      // Invoice Title
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.text("INVOICE", 25, 65);

      // Invoice Number
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`#${invoiceData.invoiceNo}`, 150, 65);

      // Date Information
      doc.setFontSize(8);
      doc.text("Date Information", 150, 55);
      const dateStr = new Date().toLocaleDateString("en-IN");
      doc.setFontSize(9);
      doc.text(dateStr, 150, 60);

      // BILL FROM
      doc.setTextColor(239, 80, 80);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("BILL FROM:", 25, 75);

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(invoiceData.company.name || "Decoratio Wedding Decor", 25, 80);
      doc.text(invoiceData.company.address || "Thirurangadi, Malappuram", 25, 84);
      doc.text(`Phone: ${invoiceData.company.phone || "9895578840"}`, 25, 88);
      doc.text(invoiceData.company.email || "", 25, 92);

      // INVOICE TO
      doc.setTextColor(239, 80, 80);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("INVOICE TO:", 150, 75);

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(invoiceData.customer.name || "", 150, 80);
      doc.text(invoiceData.customer.place || "", 150, 84);
      doc.text(invoiceData.customer.phone || "", 150, 88);

      // Table Header
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(20, 95, 170, 10, 2, 2, "F");

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("NO.", 25, 101);
      doc.text("Item Description", 45, 101);
      doc.text("Price", 120, 101);
      doc.text("Qty.", 145, 101);
      doc.text("Total", 170, 101);

      // Table Rows with auto page break
      let yPos = 113;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);

      invoiceData.items.forEach((item, index) => {
        const rowNum = String(index + 1).padStart(2, "0");
        const descLines = doc.splitTextToSize(item.name, 65);
        const rowHeight = descLines.length > 1 ? 12 : 10;

        const maxYPos = doc.internal.getNumberOfPages() === 1 ? 240 : 265;
        if (yPos + rowHeight > maxYPos) {
          doc.addPage();
          doc.setFillColor(240, 240, 240);
          doc.rect(0, 0, 210, 297, "F");
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(15, 20, 180, 260, 3, 3, "F");
          doc.setFillColor(245, 245, 245);
          doc.roundedRect(20, 30, 170, 10, 2, 2, "F");
          doc.setTextColor(0, 0, 0);
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.text("NO.", 25, 36);
          doc.text("Item Description", 45, 36);
          doc.text("Price", 120, 36);
          doc.text("Qty.", 145, 36);
          doc.text("Total", 170, 36);
          yPos = 48;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
        }

        doc.text(rowNum, 25, yPos);
        doc.text(descLines, 45, yPos);
        doc.text(`Rs ${Math.round(Number(item.price)).toLocaleString("en-IN")}`, 120, yPos);
        doc.text(String(item.qty), 150, yPos);
        doc.text(`Rs ${Math.round(Number(item.total)).toLocaleString("en-IN")}`, 170, yPos);
        yPos += rowHeight;
      });

      // Check space for footer
      if (yPos > 190) {
        doc.addPage();
        doc.setFillColor(240, 240, 240);
        doc.rect(0, 0, 210, 297, "F");
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(15, 20, 180, 260, 3, 3, "F");
        yPos = 40;
      }

      // Subtotal Section
      const subtotalY = yPos + 10;
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.text("Sub total", 130, subtotalY);
      doc.text(`Rs ${Math.round(invoiceData.subtotal).toLocaleString("en-IN")}`, 175, subtotalY);
      doc.text("Advance", 130, subtotalY + 12);
      doc.text(`Rs ${Math.round(invoiceData.advance).toLocaleString("en-IN")}`, 175, subtotalY + 12);

      // Total Highlight Box
      doc.setFillColor(239, 80, 80);
      doc.roundedRect(125, subtotalY + 18, 65, 12, 3, 3, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Total", 135, subtotalY + 25);
      doc.text(`Rs ${Math.round(invoiceData.total).toLocaleString("en-IN")}`, 170, subtotalY + 25);

      // Terms & Conditions
      const termsY = subtotalY + 40;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      doc.text("TERMS & CONDITIONS", 25, termsY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      const termsText = doc.splitTextToSize(invoiceData.terms, 85);
      doc.text(termsText, 25, termsY + 5);

      // Signature and contact
      const sigY = 265;
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      try {
        const signatureUrl = "/signature.png";
        doc.addImage(signatureUrl, "PNG", 135, sigY + 2, 40, 15);
      } catch (err) {
        console.warn("Signature not found, skipping:", err);
      }
      doc.text("Amal Sidhan", 135, sigY, { align: "left" });
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Thank you ", 25, sigY);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text("9895578840", 25, sigY + 6);
      doc.text("decoratio@gmail.com", 25, sigY + 11);

      console.log("PDF generated successfully");
      return doc;
    } catch (err) {
      console.error("PDF generation failed:", err);
      throw err;
    }
  };

  // -------------------- Validation --------------------
  const validateInvoice = () => {
    console.log("Validating invoice...");
    if (!customer.name || customer.name.trim() === "") {
      showNotification("Please enter customer name", "#b32d2e");
      return false;
    }
    if (!items || items.length === 0) {
      showNotification("Please add at least one item", "#b32d2e");
      return false;
    }
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.desc || it.desc.trim() === "") {
        showNotification(`Please enter description for item ${i + 1}`, "#b32d2e");
        return false;
      }
      if (!it.qty || Number(it.qty) <= 0) {
        showNotification(`Please enter valid quantity for item ${i + 1}`, "#b32d2e");
        return false;
      }
      if (!it.price || Number(it.price) <= 0) {
        showNotification(`Please enter valid price for item ${i + 1}`, "#b32d2e");
        return false;
      }
    }
    console.log("Validation passed");
    return true;
  };

  // -------------------- Preview --------------------
  const handlePreview = async () => {
    console.log("Starting preview...");
    if (!validateInvoice()) return;

    try {
      const invoiceData = {
        type: "invoice",
        invoiceNo: invoiceNo,
        customer: customer,
        items: items.map((it) => ({
          name: it.desc, // Fixed: Use it.desc instead of invalid string
          price: Number(it.price),
          qty: Number(it.qty),
          total: Number(it.qty) * Number(it.price),
        })),
        company,
        subtotal,
        advance: Number(advanceAmount),
        total,
        terms,
      };

      const doc = generatePDF(invoiceData);
      const fullDataUrl = doc.output("dataurlstring");
      setPdfDataUrl(fullDataUrl);
      setShowPreview(true);
      showNotification(
        "PDF preview opened. Tap the share icon to save to 'Decoratio Invoices' folder.",
        "#235347"
      );
      console.log("Preview generated successfully");
    } catch (err) {
      console.error("Preview failed:", err);
      showNotification("Failed to generate PDF preview. Check console for details.", "#b32d2e");
    }
  };

  // -------------------- Save / Download PDF --------------------
  const handleSavePDF = async () => {
    console.log("Starting handleSavePDF...");
    if (!validateInvoice()) return;

    try {
      const invoiceData = {
        type: "invoice",
        invoiceNo: invoiceNo,
        customer: customer,
        items: items.map((it) => ({
          name: it.desc,
          price: Number(it.price),
          qty: Number(it.qty),
          total: Number(it.qty) * Number(it.price),
        })),
        company,
        subtotal,
        advance: Number(advanceAmount),
        total,
        terms,
        createdAt: new Date().toISOString(),
      };

      const doc = generatePDF(invoiceData);
      const fileName = `invoice-${invoiceNo}.pdf`;
      const pdfBlob = doc.output("blob");
      console.log("PDF blob created, size:", pdfBlob.size);

      if (Capacitor.isNativePlatform()) {
        console.log("Running in Capacitor, attempting Filesystem save...");
        try {
          // Request storage permissions
          const permission = await Filesystem.requestPermissions();
          console.log("Filesystem permissions:", permission);

          if (permission.publicStorage !== "granted") {
            showNotification(
              "Storage permission denied. Please grant storage access in app settings and try again.",
              "#b32d2e"
            );
            await sharePDF(pdfBlob, fileName);
            return;
          }

          // Convert blob to base64
          const base64Data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === "string") {
                resolve(reader.result.split(",")[1]);
              } else {
                reject(new Error("Failed to convert blob to base64"));
              }
            };
            reader.onerror = () => reject(new Error("FileReader error"));
            reader.readAsDataURL(pdfBlob);
          });
          console.log("Base64 conversion successful, length:", base64Data.length);

          // Define the target directory
          const targetDir = Directory.Documents;
          const folderPath = "Decoratio Invoices";
          const fullPath = `${folderPath}/${fileName}`;

          // Create directory
          try {
            await Filesystem.mkdir({
              path: folderPath,
              directory: targetDir,
              recursive: true,
            });
            console.log(`Directory ${folderPath} created or already exists`);
          } catch (mkdirErr) {
            console.warn("Directory creation failed, may already exist:", mkdirErr);
          }

          // Save the file
          const writeResult = await Filesystem.writeFile({
            path: fullPath,
            data: base64Data,
            directory: targetDir,
            recursive: true,
          });
          console.log("File saved successfully:", writeResult);

          showNotification(
            `PDF saved to Documents/${folderPath}/${fileName}. Check your file manager.`,
            "#235347"
          );

          // Save to history and reset form
          saveToHistory(invoiceData);
          resetForm();
        } catch (fsErr) {
          console.error("Filesystem save failed:", fsErr);
          showNotification(
            `Failed to save PDF: ${fsErr.message || fsErr}. Using share option.`,
            "#b32d2e"
          );
          await sharePDF(pdfBlob, fileName);
        }
      } else {
        // Web app: Direct download
        console.log("Running in web, attempting direct download...");
        try {
          const url = URL.createObjectURL(pdfBlob);
          const link = document.createElement("a");
          link.href = url;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }, 200);
          showNotification(
            `Downloading ${fileName}. Check your Downloads folder.`,
            "#235347"
          );

          // Save to history and reset form
          saveToHistory(invoiceData);
          resetForm();
        } catch (downloadErr) {
          console.error("Direct download failed:", downloadErr);
          showNotification(
            `Download failed: ${downloadErr.message || downloadErr}. Try 'Preview PDF'.`,
            "#b32d2e"
          );
          setPdfDataUrl(doc.output("dataurlstring"));
          setShowPreview(true);
        }
      }
    } catch (err) {
      console.error("Save failed:", err);
      showNotification(
        `Failed to save PDF: ${err.message || err}. Try 'Preview PDF' and save manually.`,
        "#b32d2e"
      );
    }
  };

  // Helper function to share PDF on mobile
  const sharePDF = async (pdfBlob, fileName) => {
    try {
      // Convert blob to base64 for sharing
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            resolve(reader.result.split(",")[1]);
          } else {
            reject(new Error("Failed to convert blob to base64 for sharing"));
          }
        };
        reader.onerror = () => reject(new Error("FileReader error"));
        reader.readAsDataURL(pdfBlob);
      });

      // Use Capacitor Share plugin
      await Share.share({
        title: `Invoice ${fileName}`,
        text: `Invoice ${fileName} from Amal Billing`,
        url: `data:application/pdf;base64,${base64Data}`,
        dialogTitle: "Save or Share Invoice",
      });
      showNotification(
        "Share dialog opened. Choose 'Save to Files' to store the PDF.",
        "#235347"
      );
    } catch (shareErr) {
      console.error("Share failed:", shareErr);
      showNotification(
        `Failed to share PDF: ${shareErr.message || shareErr}. Try 'Preview PDF'.`,
        "#b32d2e"
      );
      setPdfDataUrl(URL.createObjectURL(pdfBlob));
      setShowPreview(true);
    }
  };

  // Helper function to save to history
  const saveToHistory = (invoiceData) => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      arr.unshift({
        invoiceNo,
        customerName: customer.name,
        total,
        createdAt: new Date().toISOString(),
        data: invoiceData,
      });
      const trimmed = arr.slice(0, 10); // Keep last 10
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
      setHistory(trimmed);
      console.log("History saved");
    } catch (err) {
      console.error("Failed to save invoice history:", err);
      showNotification("Failed to save invoice history.", "#b32d2e");
    }
  };

  // Helper function to reset form
  const resetForm = () => {
    setInvoiceNo((prev) => prev + 1);
    setCustomer({ name: "", place: "", phone: "" });
    setItems([]);
    setAdvanceAmount(0);
    setShowPreview(false);
    setPdfDataUrl("");
    console.log("Form reset");
  };

  // -------------------- Print --------------------
  const handlePrint = async () => {
    console.log("Starting print...");
    if (!validateInvoice()) return;

    if (isMobile) {
      await handlePreview();
      showNotification("Preview opened. Use device Print/Share from preview.");
      return;
    }

    window.print();
    setInvoiceNo((prev) => prev + 1);
    setCustomer({ name: "", place: "", phone: "" });
    setItems([]);
    setAdvanceAmount(0);
    setShowPreview(false);
    setPdfDataUrl("");
  };

  // -------------------- Reset --------------------
  const handleReset = () => {
    console.log("Starting reset...");
    const confirmReset = window.confirm(
      "Are you sure you want to reset the invoice form? This will clear all current data. Click OK to proceed, or Cancel to keep the data."
    );
    if (!confirmReset) return;

    const clearHistory = window.confirm(
      "Do you also want to clear the invoice history? This cannot be undone."
    );

    // Reset form to default values
    setInvoiceNo(787);
    setCustomer({ name: "", place: "", phone: "" });
    setCompany({
      name: "Decoratio wedding.decor",
      phone: "9895578840",
      address: "Thirurangadi, Malappuram",
    });
    setItems([{ desc: "Stage", qty: 1, price: 50000 }]);
    setAdvanceAmount(0);
    setTerms(
      "By booking with Decoratio Wedding Décor, Thirurangadi, Malappuram, Kerala, clients agree to our terms and conditions. A non-refundable advance is required to confirm the booking, and the remaining payment must be cleared before the event. Any last-minute changes or additional requests may lead to extra charges. We are not responsible for delays or damages caused by factors beyond our control. Photos or videos of the décor may be used for our portfolio unless informed otherwise in writing."
    );
    setShowPreview(false);
    setPdfDataUrl("");

    // Clear draft from localStorage
    localStorage.removeItem(STORAGE_KEY);

    // Clear history if user confirmed
    if (clearHistory) {
      localStorage.removeItem(HISTORY_KEY);
      setHistory([]);
      showNotification("Invoice and history reset!", "#b32d2e");
    } else {
      showNotification("Invoice reset!");
    }
  };

  // -------------------- Items helpers --------------------
  const addItem = () => setItems([...items, { desc: "", qty: 1, price: 0 }]);
  const removeItem = (i) => setItems(items.filter((_, x) => x !== i));

  // -------------------- History actions --------------------
  const handleLoadHistory = (entry) => {
    if (!entry?.data) return;
    const d = entry.data;
    setInvoiceNo(d.invoiceNo || invoiceNo);
    setCustomer(d.customer || { name: "", place: "", phone: "" });
    setItems(d.items?.map((it) => ({ desc: it.name, qty: it.qty, price: it.price })) || []);
    setAdvanceAmount(d.advance || 0);
    setTerms(d.terms || terms);
    setShowPreview(false);
    setPdfDataUrl("");
    showNotification(`Loaded invoice ${entry.invoiceNo}`);
  };

  const handlePreviewHistory = (entry) => {
    if (!entry?.data) return;
    const doc = generatePDF(entry.data);
    setPdfDataUrl(doc.output("dataurlstring"));
    setShowPreview(true);
  };

  const handleDeleteHistory = (idx) => {
    const arr = [...history];
    arr.splice(idx, 1);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(arr));
    setHistory(arr);
    showNotification("History item deleted", "#b32d2e");
  };

  // -------------------- JSX --------------------
  return (
    <div
      className="p-6"
      style={{ backgroundColor: "#051F20", minHeight: "100vh", maxWidth: "100vw", overflowX: "hidden" }}
    >
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-layout { display: block !important; min-height: 100vh !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { background-color: #f5f5f5 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
        @media screen { .print-layout { display: none !important; } }
        .input { border: 1px solid #235347; padding: 6px; border-radius: 4px; font-family: 'Georgia', serif; color: #8EB69B; background-color: #0B2B26; box-sizing: border-box; max-width: 100%; }
        .label { color: #DAF1DE; font-weight: bold; }
        .btn { font-family: 'Georgia', serif; color: #FFFFFF; background-color: #235347; padding: 6px 12px; border-radius: 4px; margin-right: 8px; cursor: pointer; border: none; }
        .btn:hover { background-color: #163832; }
        .history-item { background: rgba(255,255,255,0.03); padding:8px; border-radius:6px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; }
      `}</style>

      <div className="no-print" style={{ maxWidth: "100%", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ minWidth: "120px" }}>
            <label className="label">Invoice #</label>
            <input
              type="number"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(+e.target.value)}
              className="input"
              style={{ width: "100px" }}
              placeholder="Invoice #"
            />
          </div>
          <div style={{ color: "#8EB69B", textAlign: "right" }}>
            <p>Date: {date}</p>
            <p>Time: {currentTime}</p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: window.innerWidth < 768 ? "column" : "row", justifyContent: "space-between", marginBottom: "20px", gap: "20px" }}>
          <div style={{ flex: 1 }}>
            <div className="label">Bill To:</div>
            <input
              value={customer.name}
              onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              className="input w-full mb-2"
              placeholder="Name*"
            />
            <input
              value={customer.place}
              onChange={(e) => setCustomer({ ...customer, place: e.target.value })}
              className="input w-full mb-2"
              placeholder="Place"
            />
            <input
              value={customer.phone}
              onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
              className="input w-full"
              placeholder="Phone"
            />
          </div>
          <div style={{ flex: 1 }}>
            <div className="label">From:</div>
            <input
              value={company.name}
              onChange={(e) => setCompany({ ...company, name: e.target.value })}
              className="input w-full mb-2"
              placeholder="Company Name"
            />
            <input
              value={company.phone}
              onChange={(e) => setCompany({ ...company, phone: e.target.value })}
              className="input w-full mb-2"
              placeholder="Phone"
            />
            <input
              value={company.address}
              onChange={(e) => setCompany({ ...company, address: e.target.value })}
              className="input w-full"
              placeholder="Address"
            />
          </div>
        </div>

        <div className="label mb-2">Items</div>
        {items.map((it, i) => (
          <div
            key={i}
            style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "15px", border: "1px solid #235347", padding: "10px", borderRadius: "4px", width: "100%", boxSizing: "border-box" }}
          >
            <input
              value={it.desc}
              onChange={(e) => {
                const upd = [...items];
                upd[i].desc = e.target.value;
                setItems(upd);
              }}
              className="input"
              placeholder="Description*"
              style={{ width: "100%" }}
            />
            <div style={{ display: "flex", gap: "10px", width: "100%" }}>
              <input
                type="number"
                value={it.qty}
                onChange={(e) => {
                  const upd = [...items];
                  upd[i].qty = +e.target.value;
                  setItems(upd);
                }}
                className="input"
                placeholder="Qty*"
                style={{ flex: 1, minWidth: "60px" }}
              />
              <input
                type="number"
                value={it.price}
                onChange={(e) => {
                  const upd = [...items];
                  upd[i].price = +e.target.value;
                  setItems(upd);
                }}
                className="input"
                placeholder="Price*"
                style={{ flex: 2, minWidth: "80px" }}
              />
              <button
                onClick={() => removeItem(i)}
                className="btn"
                style={{ backgroundColor: "red", padding: "6px 12px", minWidth: "40px", flexShrink: 0 }}
              >
                X
              </button>
            </div>
          </div>
        ))}
        <button onClick={addItem} className="btn">+ Add Item</button>

        <div className="mt-6" style={{ color: "#8EB69B" }}>
          <p>Subtotal: {formatCurrency(subtotal)}</p>
          <p style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            Advance: <input
              type="number"
              value={advanceAmount}
              onChange={(e) => setAdvanceAmount(+e.target.value)}
              className="input"
              style={{ width: "120px" }}
              placeholder="Advance"
            />
          </p>
          <h2 style={{ color: "#DAF1DE", fontSize: "20px", fontWeight: "bold" }}>Total: {formatCurrency(total)}</h2>
        </div>

        <div className="label mt-6 mb-2">Terms and Conditions</div>
        <textarea
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          className="input"
          style={{ width: "100%", height: "100px", resize: "vertical" }}
          placeholder="Enter terms..."
        />

        <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
          <button onClick={handlePreview} className="btn" style={{ minWidth: 160 }}>Preview PDF</button>
          <button onClick={handleSavePDF} className="btn" style={{ minWidth: 160 }}>Download PDF</button>
          <button onClick={handlePrint} className="btn" style={{ minWidth: 160 }}>Print Invoice</button>
          <button onClick={handleReset} className="btn" style={{ minWidth: 160, backgroundColor: "#b32d2e" }}>Reset</button>
        </div>

        {/* Inline PDF preview below the form */}
        {showPreview && (
          <div style={{ marginTop: "32px", background: "#0B2B26", borderRadius: "8px", padding: "16px" }}>
            <h3 style={{ color: "#DAF1DE", marginBottom: "12px" }}>PDF Preview</h3>
            <iframe src={pdfDataUrl} style={{ width: "100%", height: "70vh", border: "none" }} title="PDF Preview" />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button onClick={handleSavePDF} className="btn" style={{ backgroundColor: "#235347" }}>Download</button>
              <button onClick={() => setShowPreview(false)} className="btn" style={{ backgroundColor: "red" }}>Close Preview</button>
            </div>
          </div>
        )}

        {/* History Panel */}
        <div style={{ marginTop: 22 }}>
          <h3 style={{ color: "#DAF1DE", marginBottom: 8 }}>Saved Invoices (Last {history.length})</h3>
          {history.length === 0 && <div style={{ color: "#8EB69B" }}>No saved invoices yet.</div>}
          {history.map((h, idx) => (
            <div className="history-item" key={idx}>
              <div>
                <div style={{ fontWeight: "bold" }}>INV-{h.invoiceNo} — {h.customerName || "—"}</div>
                <div style={{ fontSize: 12, color: "#9fd4c0" }}>{new Date(h.createdAt).toLocaleString()}</div>
                <div style={{ fontSize: 13, color: "#DAF1DE" }}>Total: {formatCurrency(h.total)}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" onClick={() => handlePreviewHistory(h)} style={{ padding: "6px 8px" }}>Preview</button>
                <button className="btn" onClick={() => handleLoadHistory(h)} style={{ padding: "6px 8px" }}>Load</button>
                <button className="btn" onClick={() => handleDeleteHistory(idx)} style={{ padding: "6px 8px", backgroundColor: "#b32d2e" }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Print-friendly layout */}
      <div className="print-layout" style={{ position: "relative", width: "100%", minHeight: "100vh", backgroundColor: "#F5F5F5", padding: "40px" }}>
        <div style={{ fontFamily: "Times New Roman, serif", maxWidth: "800px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
            <div>
              <h1 style={{ fontSize: "24px", margin: 0, color: "#235347" }}>{company.name}</h1>
              <p style={{ margin: "5px 0" }}>{company.address}</p>
              <p style={{ margin: "5px 0" }}>Phone: {company.phone}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <h1 style={{ fontSize: "36px", fontWeight: "bold", margin: 0 }}>INVOICE</h1>
              <p style={{ margin: "5px 0" }}>Invoice No: INV-{invoiceNo}</p>
              <p style={{ margin: "5px 0" }}>Date: {date}</p>
            </div>
          </div>

          <div style={{ marginBottom: "30px" }}>
            <b style={{ color: "#235347" }}>Bill To:</b>
            <div>{customer.name}</div>
            <div>{customer.place}</div>
            <div>{customer.phone}</div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "30px" }}>
            <thead>
              <tr style={{ backgroundColor: "#235347", color: "white" }}>
                <th style={{ padding: "10px", textAlign: "left" }}>Description</th>
                <th style={{ padding: "10px", textAlign: "center" }}>Qty</th>
                <th style={{ padding: "10px", textAlign: "right" }}>Price</th>
                <th style={{ padding: "10px", textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #ddd" }}>
                  <td style={{ padding: "8px" }}>{it.desc}</td>
                  <td style={{ padding: "8px", textAlign: "center" }}>{it.qty}</td>
                  <td style={{ padding: "8px", textAlign: "right" }}>{formatCurrency(it.price)}</td>
                  <td style={{ padding: "8px", textAlign: "right" }}>{formatCurrency(it.qty * it.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "30px" }}>
            <div style={{ width: "300px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Advance:</span>
                <span>{formatCurrency(advanceAmount)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", fontWeight: "bold", fontSize: "18px", color: "#F53127", borderTop: "2px solid #235347", paddingTop: "10px" }}>
                <span>Total:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "30px" }}>
            <b>Terms and Conditions:</b>
            <p style={{ marginTop: "5px", fontSize: "12px" }}>{terms}</p>
          </div>

          <div style={{ marginTop: "40px", textAlign: "center", fontSize: "20px", fontStyle: "italic", color: "#235347", fontWeight: "bold" }}>
            Thank You!
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;