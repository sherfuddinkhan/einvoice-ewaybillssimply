import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from "react-router-dom";
import { useAuth } from "../../components/AuthContext";
// LocalStorage Keys
const EWAY_KEY = "iris_eway_session";
const LOGIN_RESPONSE_KEY = 'iris_login_data';
const LATEST_EWB_KEY = 'latestEwbData';
const EWB_HISTORY_KEY = 'ewbHistory';
const STORAGE_KEY2 = "iris_einvoice_irn_ewabill";


const EwbGenerateAndPrint = () => {
    const { token, companyId } = useAuth();
    console.log("token",token)
    console.log("companyId",companyId )
    // Get values directly from localStorage
    const [selectedEnv, setSelectedEnv] = useState(
      localStorage.getItem("connectionType") || "DEFAULT"
    );
  const location = useLocation();
     const invoiceData = location.state?.invoiceData || {};
    const receivedData = location.state || {};
  const dynamicId = receivedData.id || location.state?.pid;
 console.log("invoicedata",invoiceData)
  // 1. Initial State Hooks
  const [authCredentials, setAuthCredentials] = useState({ token: "YOUR_AUTH_TOKEN", companyId: "YOUR_COMPANY_ID" });

  const [formData, setFormData] = useState({
  // ============================================
  // DOCUMENT
  // ============================================
  supplyType: "O",
  subSupplyType: "1",
  docType: "INV",
  invType: "B2B",

  transactionType: "Regular",

  docNo: "",
  docDate: "",

  // ============================================
  // SELLER (BILL FROM)
  // ============================================
  fromGstin: "",
  fromTrdName: "",
  fromLegalName: "",
  fromAddr1: "",
  fromAddr2: "",
  fromPlace: "",
  fromPincode: "",
  fromStateCode: "",
  actFromStateCode: "",

  // ============================================
  // DISPATCH FROM
  // ============================================
  dispatchFromGstin: "",
  dispatchFromTradeName: "",
  dispatchFromLegalName: "",
  dispatchFromAddr1: "",
  dispatchFromAddr2: "",
  dispatchFromPlace: "",
  dispatchFromPincode: "",
  dispatchFromStateCode: "",

  // ============================================
  // BUYER (BILL TO)
  // ============================================
  buyerGstin: "",
  buyerTradeName: "",
  buyerLegalName: "",
  buyerAddr1: "",
  buyerAddr2: "",
  buyerPlace: "",
  buyerPincode: "",
  buyerStateCode: "",

  // ============================================
  // TO (Payload Fields)
  // These will be populated from Buyer while
  // generating the payload.
  // ============================================
  toGstin: "",
  toTrdName: "",
  toLegalName: "",
  toAddr1: "",
  toAddr2: "",
  toPlace: "",
  toPincode: "",
  toStateCode: "",
  actToStateCode: "",

  // ============================================
  // SHIP TO
  // ============================================
  shipToGstin: "",
  shipToTradeName: "",
  shipToLegalName: "",
  shipToAddr1: "",
  shipToAddr2: "",
  shipToPlace: "",
  shipToPincode: "",
  shipToStateCode: "",

  // ============================================
  // VALUE DETAILS
  // ============================================
  totalValue: 0,
  cgstValue: 0,
  sgstValue: 0,
  igstValue: 0,
  cessValue: 0,
  cessNonAdvolValue: 0,
  otherValue: 0,
  totInvValue: 0,

  // ============================================
  // TRANSPORT
  // ============================================
  transMode: "1",
  transDistance: "",
  transDocDate: "",
  transDocNo: "",
  transporterId: "",
  transporterName: "",
  vehicleNo: "",
  vehicleType: "R",

  // ============================================
  // ITEMS
  // ============================================
  itemList: [],

  // ============================================
  // SYSTEM
  // ============================================
  companyId: null,
  userGstin: "",
  forceDuplicateCheck: true,
});

  const [pdfMessage, setPdfMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPdf, setShowPdf] = useState(false);
  const [apiResponse, setApiResponse] = useState(null);


    // Read latest values from localStorage
    const currentConnectionType =
      localStorage.getItem("connectionType") || "DEFAULT";
  const safeParse = (v, fallback = {}) => {
    try {
      return JSON.parse(v ?? "null") ?? fallback;
    } catch {
      return fallback;
    }
  };

  // 2. Inline Header Configuration Utility
  const getRequestHeaders = (productName = "TOPAZ") => ({
    "X-Auth-Token": authCredentials?.token || "",
    "companyId": authCredentials?.companyId || "",
    "product": productName,
    "Content-Type": "application/json",
      ConnectionType: currentConnectionType,
  });

  // 3. Dynamic Structural Data Binding
  useEffect(() => {
    const sessionData = safeParse(sessionStorage.getItem(EWAY_KEY));
    
    const parsedToken = sessionData?.token || sessionData?.fullResponse?.response?.token || null;
    const parsedCompanyId = sessionData?.fullResponse?.response?.companyid || null;
    const parsedGstin = invoiceData.gstin || sessionData?.userGstin || null;

    setAuthCredentials({
      token: parsedToken,
      companyId: String(parsedCompanyId),
    });
      const sellerStateCode =
         invoiceData.clients?.masterStateNames?.stateCode;

      const buyerStateCode =
      invoiceData.buyerClients?.masterStateNames?.stateCode;

      const isInterState =
      String(sellerStateCode) !== String(buyerStateCode);
    // Process array elements dynamically from invoiceProductDetails
    const mappedItems = (invoiceData.invoiceProductDetails || []).map(item => {
      const taxableAmt = parseFloat(item.totalAmount) || 0;
      const gstPercentage = parseFloat(item.gstPer) || 0;
      
      // Compute standard breakdowns dynamically if arrays yield null
      const computedTotalTax = taxableAmt * (gstPercentage / 100);
      const halfTaxAmount = computedTotalTax / 2;

     return {
  productName: item.description?.substring(0, 50) || "",
  productDesc: item.description || "",
  hsnCode: item.hsncode || "730411",
  quantity: Number(item.quantity) || 1,
  qtyUnit: item.uom || "NOS",
  taxableAmount: taxableAmt,

  cgstRate: isInterState ? 0 : gstPercentage / 2,
  sgstRate: isInterState ? 0 : gstPercentage / 2,
  igstRate: isInterState ? gstPercentage : 0,

  camt: isInterState ? 0 : (Number(item.cgstAmount) || halfTaxAmount),
  samt: isInterState ? 0 : (Number(item.sgstAmount) || halfTaxAmount),
  iamt: isInterState
    ? Number(item.igstAmount || computedTotalTax)
    : 0,

  cessRate: 0,
  cessNonAdvol: 0,
  csamt: 0,
  txp: "T",
};
    });


   const aggregatedTaxable = mappedItems.reduce(
  (sum, item) => sum + Number(item.taxableAmount || 0),
  0
);

const aggregatedCgst = mappedItems.reduce(
  (sum, item) => sum + Number(item.camt || 0),
  0
);

const aggregatedSgst = mappedItems.reduce(
  (sum, item) => sum + Number(item.samt || 0),
  0
);

const aggregatedIgst = mappedItems.reduce(
  (sum, item) => sum + Number(item.iamt || 0),
  0
);

const aggregatedInvoiceTotal =
  aggregatedTaxable +
  aggregatedCgst +
  aggregatedSgst +
  aggregatedIgst;

    // Determine fallback values for template text fields safely
    const formattedVehicleNo = invoiceData.vehicleNo === "vehicle no" ? "AP28BN4797" : (invoiceData.vehicleNo || "AP28BN4797");
    const formattedBuyerGstin = (invoiceData.buyerClients?.gstin === "." || !invoiceData.buyerClients?.gstin) ? "36AAAAU1183B1Z0" : invoiceData.buyerClients.gstin;

setFormData((prev) => ({
  ...prev,

  //=================================================
  // DOCUMENT
  //=================================================
  docNo: invoiceData.invoiceNumber || "",
  docDate: invoiceData.deliveryNoteDate || "",

  //=================================================
  // SELLER (BILL FROM)
  //=================================================
  fromGstin: parsedGstin,
  fromTrdName: invoiceData.company_Name || "",
  fromLegalName: invoiceData.company_Name || "",
  fromAddr1: invoiceData.company_Address || "",
  fromAddr2: invoiceData.company_City || "",
  fromPlace: invoiceData.company_City || "",
  fromPincode: Number(invoiceData.company_PINCode) || "",
  fromStateCode: Number(invoiceData.clients?.masterStateNames?.stateCode) || "",
  actFromStateCode: invoiceData.clients?.masterStateNames?.stateCode || "",

  //=================================================
  // DISPATCH FROM
  // (Defaults to Seller. User can edit.)
  //=================================================
  dispatchFromGstin:
    invoiceData.dispatchFromGstin || parsedGstin,

  dispatchFromTradeName:
    invoiceData.dispatchFromTradeName ||
    invoiceData.company_Name ||
    "",

  dispatchFromLegalName:
    invoiceData.dispatchFromLegalName ||
    invoiceData.company_Name ||
    "",

  dispatchFromAddr1:
    invoiceData.dispatchFromAddr1 ||
    invoiceData.company_Address ||
    "",

  dispatchFromAddr2:
    invoiceData.dispatchFromAddr2 ||
    invoiceData.company_City ||
    "",

  dispatchFromPlace:
    invoiceData.dispatchFromPlace ||
    invoiceData.company_City ||
    "",

  dispatchFromPincode:
    Number(invoiceData.dispatchFromPincode) ||
    Number(invoiceData.company_PINCode) ||
    "",

  dispatchFromStateCode:
    Number(invoiceData.dispatchFromStateCode) ||
    Number(invoiceData.clients?.masterStateNames?.stateCode) ||
    "",

  //=================================================
  // BUYER (BILL TO)
  //=================================================
  buyerGstin: formattedBuyerGstin,
  buyerTradeName: invoiceData.buyerClients?.companyName || "",
  buyerLegalName: invoiceData.buyerClients?.companyName || "",
  buyerAddr1: invoiceData.buyerClients?.officeAddress || "",
  buyerAddr2: invoiceData.buyerClients?.poBox || "",
  buyerPlace:
    invoiceData.buyerClients?.city ||
    invoiceData.buyerClients?.stateName ||
    "",
  buyerPincode:
    Number(invoiceData.buyerClients?.pinCode) || "",
  buyerStateCode:
    Number(invoiceData.buyerClients?.masterStateNames?.stateCode) || "",

  //=================================================
  // BILL TO (Payload Copy)
  //=================================================
  toGstin: formattedBuyerGstin,
  toTrdName: invoiceData.buyerClients?.companyName || "",
  toLegalName: invoiceData.buyerClients?.companyName || "",
  toAddr1: invoiceData.buyerClients?.officeAddress || "",
  toAddr2: invoiceData.buyerClients?.poBox || "",
  toPlace:
    invoiceData.buyerClients?.city ||
    invoiceData.buyerClients?.stateName ||
    "",
  toPincode:
    Number(invoiceData.buyerClients?.pinCode) || "",
  toStateCode:
    Number(invoiceData.buyerClients?.masterStateNames?.stateCode) || "",
  actToStateCode:
    invoiceData.buyerClients?.masterStateNames?.stateCode || "",

  //=================================================
  // SHIP TO
  // (Defaults to Buyer. User can edit.)
  //=================================================
  shipToGstin:
    invoiceData.shipToClient?.gstin ||
    formattedBuyerGstin,

  shipToTradeName:
    invoiceData.shipToClient?.companyName ||
    invoiceData.buyerClients?.companyName ||
    "",

  shipToLegalName:
    invoiceData.shipToClient?.companyName ||
    invoiceData.buyerClients?.companyName ||
    "",

  shipToAddr1:
    invoiceData.shipToClient?.officeAddress ||
    invoiceData.buyerClients?.officeAddress ||
    "",

  shipToAddr2:
    invoiceData.shipToClient?.poBox ||
    invoiceData.buyerClients?.poBox ||
    "",

  shipToPlace:
    invoiceData.shipToClient?.city ||
    invoiceData.shipToClient?.stateName ||
    invoiceData.buyerClients?.city ||
    invoiceData.buyerClients?.stateName ||
    "",

  shipToPincode:
    Number(invoiceData.shipToClient?.pinCode) ||
    Number(invoiceData.buyerClients?.pinCode) ||
    "",

  shipToStateCode:
    Number(invoiceData.shipToClient?.masterStateNames?.stateCode) ||
    Number(invoiceData.buyerClients?.masterStateNames?.stateCode) ||
    "",

  //=================================================
  // VALUE DETAILS
  //=================================================
  totalValue: aggregatedTaxable,
  cgstValue: aggregatedCgst,
  sgstValue: aggregatedSgst,
  igstValue: aggregatedIgst,
  cessValue: 0,
  cessNonAdvolValue: 0,
  otherValue: 0,
  totInvValue: aggregatedInvoiceTotal,

  //=================================================
  // TRANSPORT
  //=================================================
  transMode: "1",
  transDistance: invoiceData.distance || "",
  transDocDate: invoiceData.deliveryNoteDate || "",
  transDocNo: invoiceData.transporterDocNo || "",
  transporterId: invoiceData.transporterID || "",
  transporterName: invoiceData.transporterName || "",
  vehicleNo: formattedVehicleNo,
  vehicleType: "R",

  //=================================================
  // ITEMS
  //=================================================
  itemList: mappedItems,

  //=================================================
  // SYSTEM
  //=================================================
  companyId: null,
  userGstin: parsedGstin,
}));
  }, []);
/// for  Naming convention of items//
const formatItemLabel = (field) => {
  switch (field) {
    case "productName":
      return "Product Name";
    case "productDesc":
      return "Product Description";
    case "hsnCode":
      return "HSN Code";
    case "quantity":
      return "Quantity";
    case "qtyUnit":
      return "Quantity Unit";
    case "taxableAmount":
      return "Taxable Amount";
    case "sgstRate":
      return "SGST Rate (%)";
    case "cgstRate":
      return "CGST Rate (%)";
    case "igstRate":
      return "IGST Rate (%)";
    case "cessRate":
      return "CESS Rate (%)";
    case "cessNonAdvol":
      return "CESS Non Advol";
    case "iamt":
      return "IGST Amount";
    case "camt":
      return "CGST Amount";
    case "samt":
      return "SGST Amount";
    case "csamt":
      return "CESS Amount";
    case "txp":
      return "Tax Type";
    default:
      return field;
  }
};

  // ----------------- LOCAL STORAGE SAVE -----------------
  const saveToLocalStorage = (fullResponse) => {
    const resp = fullResponse.response;
    const ewbData = {
      generatedAt: new Date().toISOString(),
      ewbNo: resp.ewbNo,
      validUpto: resp.validUpto,
      fullApiResponse: fullResponse,
      payloadUsed: formData,
      qrCode: resp.qrCode || null,
      barcode: resp.barcode || null,
    };

    localStorage.setItem(LATEST_EWB_KEY, JSON.stringify(ewbData));

    let history = JSON.parse(localStorage.getItem(EWB_HISTORY_KEY) || '[]');
    history = history.filter(h => h.ewbNo !== resp.ewbNo);
    history.unshift(ewbData);
    if (history.length > 20) history.pop();
    localStorage.setItem(EWB_HISTORY_KEY, JSON.stringify(history));
  };

  // ----------------- FORM HANDLERS -----------------
  const handleChange = (e) => {
    const { name, value } = e.target;
      console.log("Changing:", name, value);
    setFormData(prev => ({ ...prev, [name]: value }));
  };
 // ----------------- ITEM HANDLERS -----------------

const handleItemChange = (index, e) => {
  const { name, value } = e.target;

  setFormData((prev) => {
    const updatedItems = [...prev.itemList];

    updatedItems[index] = {
      ...updatedItems[index],
      [name]: value,
    };

    return {
      ...prev,
      itemList: updatedItems,
    };
  });
};

const addItem = () => {
  setFormData((prev) => ({
    ...prev,
    itemList: [
      ...prev.itemList,
      {
        productName: "",
        productDesc: "",
        hsnCode: "",
        quantity: 1,
        qtyUnit: "NOS",
        taxableAmount: 0,
        sgstRate: 0,
        cgstRate: 0,
        igstRate: 0,
        cessRate: 0,
        cessNonAdvol: 0,
        iamt: 0,
        camt: 0,
        samt: 0,
        csamt: 0,
        txp: "T",
      },
    ],
  }));
};

const removeItem = (index) => {
  setFormData((prev) => ({
    ...prev,
    itemList: prev.itemList.filter((_, i) => i !== index),
  }));
};


  // ----------------- SUBMIT HANDLER -----------------
 const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setError("");
  setApiResponse(null);

  const headers = getRequestHeaders("TOPAZ");

  try {
    const res = await axios.post(
      "https://einvoice.fcssoftwares.com/api/gst/ewaybill/generate",
      formData,
      { headers }
    );

    if (res.data.status === "SUCCESS" && res.data.response) {
      setApiResponse(res.data);
      saveToLocalStorage(res.data);
      // Automatically save generated IRN details to DB
  const saved = await handleSaveToDB(res.data);
    } else {
      setApiResponse(res.data); // Store failure response also
      setError(res.data.message || "E-Way Bill generation failed");
    }
  } catch (err) {
    const errorData = err.response?.data || {
      message: err.message || "Unknown error"
    };

    setApiResponse(errorData); // Save entire error response
    setError(errorData.message);
  } finally {
    setLoading(false);
  }
};

const handleSaveToDB = async (generatedResponse = apiResponse) => {
  if (!generatedResponse) {
    alert("No data available to save.");
    return false;
  }

  const apiData = generatedResponse.response || generatedResponse;

  // Prefer DB key from invoice if available
  const invoiceData = JSON.parse(
    localStorage.getItem("selectedInvoice") || "{}"
  );

  const dynamicId =
    invoiceData?.keyID ||
    receivedData?.id ||
    location.state?.pid;

  if (!dynamicId) {
    alert("Invoice ID not found.");
    return false;
  }

  const putPayload = {
    id: Number(dynamicId),

    eWayBillNumber: String(apiData.ewbNo || ""),

    docNo: String(apiData.docNo || ""),

    docDate: apiData.docDate || "",

    ewbDate: apiData.ewbDate || "",

    vehicleNo: apiData.vehicleNo || "",

    ewayQrCode: apiData.qrCode || "",

    barcode: apiData.barcode || ""
  };

  console.log("PUT Payload:", putPayload);

  try {
    setLoading(true);

    const res = await fetch(
      "https://einvoice.fcssoftwares.com/api/OrderList/UpdateEWBetailsToInvoice",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ConnectionType": currentConnectionType || "Online",
          ...(token && {
            Authorization: `Bearer ${token}`
          })
        },
        body: JSON.stringify(putPayload)
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText || "Failed to update DB");
    }

    const data = await res.json();

    console.log("Database updated successfully:", data);

    alert(
      `✅ E-Way Bill Generated Successfully!\n\n🎉 Invoice updated in DB successfully!`
    );

    return true;
  } catch (error) {
    console.error("Database Save Error:", error);

    alert(
      `⚠ E-Way Bill generated successfully, but DB update failed.\n\n${error.message}`
    );

    return false;
  } finally {
    setLoading(false);
  }
};


  // ----------------- DOWNLOAD PDF -----------------
  const downloadPDF = async () => {
    try {
      const ewbNo = apiResponse?.response?.ewbNo;
      if (!ewbNo) {
        setPdfMessage("No invoice ID found.");
        return;
      }

      setPdfMessage("Processing PDF download...");
      const url = "https://einvoice.fcssoftwares.com/api/gst/ewaybill/print-details";
      const headers = getRequestHeaders("TOPAZ");

      const resp = await axios.post(
        url, 
        { ewbNo: [ewbNo.toString()] }, 
        { headers, responseType: "blob" } 
      );

      const blobUrl = window.URL.createObjectURL(
        new Blob([resp.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = blobUrl;
     link.download = `EWayBill_${ewbNo}.pdf`;;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);
      setPdfMessage("PDF downloaded successfully.");
    } catch (error) {
      console.error("PDF Download Error:", error);
      setPdfMessage("Failed to download PDF.");
    }
  };
  
const formatLabel = (text) => {
  return text
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase());
};

const isRegular =
  formData.transactionType === "Regular";

const isBillToShipTo =
  formData.transactionType === "Bill To - Ship To";

const isDispatchFrom =
  formData.transactionType === "Bill From - Dispatch From";

const isBoth =
  formData.transactionType ===
  "Bill From - Dispatch From & Bill To - Ship To";
return (
  
    <form onSubmit={handleSubmit}>

      {/* =======================================================
          TRANSACTION DETAILS
      ======================================================== */}

      <h2 style={{ color: "#1677ff", marginBottom: 20 }}>
        Transaction Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {/* Transaction Type */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label
            style={{
              fontWeight: "bold",
              marginBottom: 6,
            }}
          >
            Transaction Type
          </label>

          <select
            name="transactionType"
            value={formData.transactionType}
            onChange={handleChange}
            style={{
              padding: "8px 12px",
              border: "1px solid #ccc",
              borderRadius: 4,
            }}
          >
            <option value="Regular">
              Regular
            </option>

            <option value="Bill To - Ship To">
              Bill To - Ship To
            </option>

            <option value="Bill From - Dispatch From">
              Bill From - Dispatch From
            </option>

            <option value="Bill From - Dispatch From & Bill To - Ship To">
              Bill From - Dispatch From & Bill To - Ship To
            </option>
          </select>
        </div>

        {/* Invoice Type */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Invoice Type
          </label>

          <select
            name="invType"
            value={formData.invType}
            onChange={handleChange}
            style={{
              padding: "8px 12px",
              border: "1px solid #ccc",
              borderRadius: 4,
            }}
          >
            <option value="B2B">B2B</option>
            <option value="B2C">B2C</option>
            <option value="SEZWP">SEZWP</option>
            <option value="SEZWOP">SEZWOP</option>
            <option value="EXPWP">EXPWP</option>
            <option value="EXPWOP">EXPWOP</option>
          </select>
        </div>

        {/* Supply Type */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Supply Type
          </label>

          <input
            type="text"
            name="supplyType"
            value={formData.supplyType}
            onChange={handleChange}
          />
        </div>

        {/* Sub Supply */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Sub Supply Type
          </label>

          <input
            type="text"
            name="subSupplyType"
            value={formData.subSupplyType}
            onChange={handleChange}
          />
        </div>

        {/* Document Type */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Document Type
          </label>

          <input
            type="text"
            name="docType"
            value={formData.docType}
            onChange={handleChange}
          />
        </div>

        {/* Transport Mode */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Transport Mode
          </label>

          <select
            name="transMode"
            value={formData.transMode}
            onChange={handleChange}
          >
            <option value="1">Road</option>
            <option value="2">Rail</option>
            <option value="3">Air</option>
            <option value="4">Ship</option>
          </select>
        </div>

        {/* Vehicle Type */}

        <div style={{ display: "flex", flexDirection: "column" }}>
          <label style={{ fontWeight: "bold", marginBottom: 6 }}>
            Vehicle Type
          </label>

          <select
            name="vehicleType"
            value={formData.vehicleType}
            onChange={handleChange}
          >
            <option value="R">Regular</option>
            <option value="O">ODC</option>
          </select>
        </div>
      </div>

      <hr />

      {/* =======================================================
          DOCUMENT DETAILS
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Document Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "25px",
        }}
      >
        {[
          "docNo",
          "docDate",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type={
                field.toLowerCase().includes("date")
                  ? "date"
                  : "text"
              }
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
            />
          </div>
        ))}
      </div>

      <hr />

      {/* =======================================================
          SELLER (BILL FROM)
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Seller (Bill From) Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "fromGstin",
          "fromTrdName",
          "fromLegalName",
          "fromAddr1",
          "fromAddr2",
          "fromPlace",
          "fromPincode",
          "fromStateCode",
          "actFromStateCode",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type="text"
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
            />
          </div>
        ))}
      </div>

      <hr />
            {/* =======================================================
          DISPATCH FROM
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Dispatch From Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "dispatchFromGstin",
          "dispatchFromTradeName",
          "dispatchFromLegalName",
          "dispatchFromAddr1",
          "dispatchFromAddr2",
          "dispatchFromPlace",
          "dispatchFromPincode",
          "dispatchFromStateCode",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type="text"
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
              style={{
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: 4,
              }}
            />
          </div>
        ))}
      </div>

      <hr />

      {/* =======================================================
          BUYER (BILL TO)
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Buyer (Bill To) Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "buyerGstin",
          "buyerTradeName",
          "buyerLegalName",
          "buyerAddr1",
          "buyerAddr2",
          "buyerPlace",
          "buyerPincode",
          "buyerStateCode",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type="text"
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
              style={{
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: 4,
              }}
            />
          </div>
        ))}
      </div>

      <hr />

      {/* =======================================================
          SHIP TO
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Ship To Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "shipToGstin",
          "shipToTradeName",
          "shipToLegalName",
          "shipToAddr1",
          "shipToAddr2",
          "shipToPlace",
          "shipToPincode",
          "shipToStateCode",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type="text"
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
              style={{
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: 4,
              }}
            />
          </div>
        ))}
      </div>

      <hr />
            {/* =======================================================
          INVOICE VALUE DETAILS
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Invoice Value Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "totalValue",
          "cgstValue",
          "sgstValue",
          "igstValue",
          "cessValue",
          "cessNonAdvolValue",
          "otherValue",
          "totInvValue",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type="number"
              step="0.01"
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
              style={{
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: 4,
              }}
            />
          </div>
        ))}
      </div>

      <hr />

      {/* =======================================================
          TRANSPORT DETAILS
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Transport Details
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: "16px",
          marginBottom: "30px",
        }}
      >
        {[
          "transDistance",
          "transDocNo",
          "transDocDate",
          "transporterId",
          "transporterName",
          "vehicleNo",
        ].map((field) => (
          <div
            key={field}
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            <label
              style={{
                fontWeight: "bold",
                marginBottom: 6,
              }}
            >
              {formatLabel(field)}
            </label>

            <input
              type={
                field.toLowerCase().includes("date")
                  ? "date"
                  : "text"
              }
              name={field}
              value={formData[field] ?? ""}
              onChange={handleChange}
              style={{
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: 4,
              }}
            />
          </div>
        ))}
      </div>

      <hr />

      {/* =======================================================
          ITEM DETAILS
      ======================================================== */}

      <h2
        style={{
          color: "#1677ff",
          marginTop: 25,
          marginBottom: 20,
        }}
      >
        Item Details
      </h2>

      {formData.itemList?.map((item, index) => (
        <div
          key={index}
          style={{
            border: "1px solid #ddd",
            borderRadius: 8,
            padding: 20,
            marginBottom: 25,
            background: "#fafafa",
          }}
        >
          <h3
            style={{
              marginTop: 0,
              marginBottom: 20,
              color: "#444",
            }}
          >
            Item {index + 1}
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill,minmax(220px,1fr))",
              gap: "14px",
            }}
          >
            {Object.keys(item).map((field) => (
              <div
                key={field}
                style={{
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <label
                  style={{
                    fontWeight: "bold",
                    marginBottom: 6,
                    fontSize: 13,
                  }}
                >
                  {formatItemLabel(field)}
                </label>

                <input
                  type="text"
                  name={field}
                  value={item[field] ?? ""}
                  onChange={(e) =>
                    handleItemChange(index, e)
                  }
                  style={{
                    padding: "8px 10px",
                    border: "1px solid #ccc",
                    borderRadius: 4,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
            {/* =======================================================
          ACTION BUTTONS
      ======================================================== */}

      <div
        style={{
          display: "flex",
          gap: "15px",
          marginTop: "30px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "12px 24px",
            backgroundColor: "#1677ff",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: loading ? "not-allowed" : "pointer",
            fontSize: "15px",
            fontWeight: "bold",
          }}
        >
          {loading
            ? "Generating E-Way Bill..."
            : "Generate E-Way Bill"}
        </button>

        {apiResponse?.status === "SUCCESS" &&
          apiResponse?.response?.ewbNo && (
            <button
              type="button"
              onClick={downloadPDF}
              style={{
                padding: "12px 24px",
                backgroundColor: "#28a745",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "15px",
                fontWeight: "bold",
              }}
            >
              Download E-Way Bill PDF
            </button>
          )}
      </div>

      {/* =======================================================
          API RESPONSE
      ======================================================== */}

      {apiResponse && (
        <div
          style={{
            marginTop: "30px",
            padding: "20px",
            borderRadius: "8px",
            background:
              apiResponse.status === "SUCCESS"
                ? "#f6ffed"
                : "#fff2f0",
            border:
              apiResponse.status === "SUCCESS"
                ? "1px solid #b7eb8f"
                : "1px solid #ffccc7",
          }}
        >
          <h3
            style={{
              marginTop: 0,
              color:
                apiResponse.status === "SUCCESS"
                  ? "#389e0d"
                  : "#cf1322",
            }}
          >
            {apiResponse.status}
          </h3>

          <pre
            style={{
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              margin: 0,
            }}
          >
            {JSON.stringify(apiResponse, null, 2)}
          </pre>
        </div>
      )}
    </form>
)
};

export default EwbGenerateAndPrint;