import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { calcArea, calcTotal, calcRoomTotal } from '../utils/roomData';
import { calcRateDiscountTotal } from '../utils/roomData'; // ADDED: Discounted Rate totals breakdown
import { getBranchDetails } from '../utils/branchDetails'; // ADDED: branch-wise address + bank
import { hasVersions, versionLabel, fmtVDate, fmtVAmt } from '../utils/versionInfo'; // ADDED: version + revision history
import { SERVICE_KEYS, SERVICE_DEFS, isSectionsFormat } from '../utils/interiorServices'; // ADDED: Interior Services
import { FIXED_SM_PHONE } from '../utils/fixedPhone'; // ADDED: fixed Site Manager numbers

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5001/api').trim();
const LOGO_URL = `${API_BASE}/logo.png`;

const SECTION_META = {
  ceiling:    { label: 'Ceiling Work' },
  electrical: { label: 'Electrical Accessories' },
  wooden:     { label: 'Wooden Accessories' },
  marble:     { label: 'Marble & Plumbing' },
  general:    { label: 'General' },
};
// ADDED: Interior Services labels (Electrical keeps its existing label)
SERVICE_KEYS.forEach(k => { if (!SECTION_META[k]) SECTION_META[k] = { label: SERVICE_DEFS[k].label }; });

const C = {
  brand:     '#E8471C',
  brandDark: '#C73A14',
  dark:      '#1A1A1A',
  gray:      '#555555',
  lightGray: '#F5F5F5',
  border:    '#DDDDDD',
  white:     '#FFFFFF',
  rowAlt:    '#FAFAFA',
  sectionBg: '#FFF0EC',
};

const s = StyleSheet.create({
  page: { fontSize: 8, color: C.dark, backgroundColor: C.white, paddingBottom: 50 },

  // Header
  header: { backgroundColor: C.white, padding: '14 30 10 30', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.border },
  logo: { width: 130, height: 45 },
  headerMeta: { fontSize: 7, color: '#AAAAAA', marginTop: 2 },
  invoiceLabel: { fontSize: 11, color: C.brand, fontWeight: 'bold', letterSpacing: 2 },
  brandLine: { height: 3, backgroundColor: C.brand },

  // Client & SM info row — two columns
  infoSection: { flexDirection: 'row', padding: '10 30', backgroundColor: C.lightGray, borderBottomWidth: 1, borderBottomColor: C.border },
  infoCol: { flex: 1 },
  infoDivider: { width: 1, backgroundColor: C.border, marginHorizontal: 16 },
  infoLabel: { fontSize: 6.5, color: C.gray, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
  infoValue: { fontSize: 9.5, fontWeight: 'bold', color: C.dark, marginBottom: 1 },
  infoSub:   { fontSize: 7, color: C.gray },

  // Section heading
  sectionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.sectionBg, borderLeftWidth: 3, borderLeftColor: C.brand, padding: '5 10 5 10', marginHorizontal: 16, marginTop: 8 },
  sectionLabel: { fontSize: 8.5, fontWeight: 'bold', color: C.dark, flex: 1, letterSpacing: 0.3 },
  sectionTotal: { fontSize: 8.5, fontWeight: 'bold', color: C.brand },

  // Table
  tableWrap: { marginHorizontal: 16 },
  tableHeader: { flexDirection: 'row', backgroundColor: C.dark, paddingVertical: 4, paddingHorizontal: 4 },
  th: { fontSize: 6.5, color: C.white, fontWeight: 'bold', letterSpacing: 0.3 },
  tableRow: { flexDirection: 'row', paddingVertical: 3, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: C.border },
  tableRowAlt: { backgroundColor: C.rowAlt },
  td: { fontSize: 7, color: C.dark },
  tdBrand: { fontSize: 7, color: C.brand, fontWeight: 'bold' },

  // Room column widths — FIXED to prevent overlap
  colName:   { width: '16%' }, // CHANGED 26% → 16% to fit Discounted Rate + Total Price
  colW:      { width: '6%',  textAlign: 'center' },
  colH:      { width: '6%',  textAlign: 'center' },
  colNos:    { width: '5%',  textAlign: 'center' },
  colArea:   { width: '7%',  textAlign: 'center' },
  colType:   { width: '9%',  textAlign: 'center' },
  colRate:   { width: '12%', textAlign: 'right' },
  colTotal:  { width: '13%', textAlign: 'right' },
  colDisc:   { width: '7%',  textAlign: 'right' }, // ADDED: Discounted Rate column
  colTPrice: { width: '10%', textAlign: 'right' }, // ADDED: Total Price column
  colRemark: { width: '9%', paddingLeft: 3 }, // CHANGED 16% → 9% to fit Discounted Rate + Total Price

  // Totals
  totalInteriorRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFF0EC', borderRadius: 2, padding: '6 10', marginHorizontal: 16, marginTop: 8 },
  totalInteriorLabel: { fontSize: 8.5, fontWeight: 'bold', color: C.dark },
  totalInteriorValue: { fontSize: 8.5, fontWeight: 'bold', color: C.brand },

  subtotalRow: { flexDirection: 'row', justifyContent: 'space-between', padding: '5 10', backgroundColor: C.lightGray, borderBottomWidth: 0.5, borderBottomColor: C.border },
  subtotalLabel: { fontSize: 7.5, color: C.gray },
  subtotalValue: { fontSize: 7.5, color: C.dark, fontWeight: 'bold' },

  gstRow: { flexDirection: 'row', justifyContent: 'space-between', padding: '5 10', backgroundColor: '#FFF0EC', borderBottomWidth: 0.5, borderBottomColor: C.border },
  gstLabel: { fontSize: 7.5, color: C.brandDark, fontWeight: 'bold' },
  gstValue: { fontSize: 7.5, color: C.brandDark, fontWeight: 'bold' },

  grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.dark, padding: '8 10' },
  grandLabel: { fontSize: 10, color: C.brand, fontWeight: 'bold', letterSpacing: 0.5 },
  grandValue: { fontSize: 12, color: C.brand, fontWeight: 'bold' },

  // Notes
  notesSection: { margin: '10 16 0 16', padding: '8 10', backgroundColor: C.lightGray, borderWidth: 0.5, borderColor: C.border, borderRadius: 2 },
  notesTitle: { fontSize: 7.5, fontWeight: 'bold', marginBottom: 3, color: C.dark },
  noteText: { fontSize: 6, color: C.gray, marginBottom: 1.5, lineHeight: 1.4 },

  // Signatures
  signSection: { flexDirection: 'row', justifyContent: 'space-between', margin: '14 16 0 16', paddingTop: 8, borderTopWidth: 0.5, borderTopColor: C.border },
  signBlock: { alignItems: 'center', minWidth: 100 },
  signLine: { width: 100, height: 0.5, backgroundColor: C.dark, marginBottom: 3 },
  signName: { fontSize: 7.5, fontWeight: 'bold', color: C.dark },
  signLabel: { fontSize: 6.5, color: C.gray },

  // Footer
  footerLine: { position: 'absolute', bottom: 28, left: 16, right: 16, height: 0.5, backgroundColor: C.border },
  pageNum: { position: 'absolute', bottom: 14, right: 24, fontSize: 6.5, color: '#AAAAAA' },

  // TC page
  tcPage: { fontSize: 8, color: C.dark, backgroundColor: C.white, padding: '32 36 40 36' },
  tcTitle: { fontSize: 12, fontWeight: 'bold', color: C.dark, marginBottom: 12, letterSpacing: 0.5 },
  tcBox: { backgroundColor: '#FFF0EC', borderWidth: 1, borderColor: '#FDE8E2', borderRadius: 3, padding: '10 14', marginBottom: 8 },
  tcItem: { fontSize: 8.5, color: '#333', lineHeight: 1.6, marginBottom: 3 },
  tcBullet: { width: 10, color: C.brand, fontWeight: 'bold' },

  payTitle: { fontSize: 11, fontWeight: 'bold', textAlign: 'center', letterSpacing: 1, marginBottom: 10 },
  payTh: { fontSize: 6.5, color: C.white, fontWeight: 'bold', letterSpacing: 0.3, padding: '4 5' },
  payTd: { fontSize: 7, color: C.dark, padding: '8 5', borderBottomWidth: 0.5, borderBottomColor: C.border },
});

const fmt = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;
const dateStr = (d) => new Date(d || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

// Whether a single table row actually has values entered by the user.
// Default/placeholder rows (named but all-zero) count as empty, so untouched
// rooms & sections don't print. A row counts as filled if any measurement,
// quantity, rate, or computed total is greater than zero.
const rowHasValue = (it, isAccessory) => {
  if (!it) return false;
  const n = v => Number(v) || 0;
  if (isAccessory) return n(it.nos) > 0 || n(it.unitCost) > 0;
  return n(it.width) > 0 || n(it.height) > 0 || n(it.nos) > 0 || n(it.unitCost) > 0 || calcTotal(it) > 0;
};
// Whether a room/section has at least one filled row.
const sectionHasValues = (items, isAccessory) =>
  Array.isArray(items) && items.some(it => rowHasValue(it, isAccessory));

const DEFAULT_NOTES = [
  'Sylvan 30 years for Kitchen and 21 years BWP 710 for other areas will be Provided.',
  'Hardware Hinges "Nimmi Brand" Total House Soft closing will be Provided.',
  'Kitchen Tandem Baskets will be Provided Hettich brand.',
  'All civil works, granite & tiles will be extra costing.',
  'All electrical fittings and accessories not included in above quotation.',
  'Handles 4" & 6" and 8" (price range upto Rs.500 per Handle) will be provided.',
  'Only kitchen base will be g-profile or gola profile.',
  'Laminates (Price Range from Rs.2000 to Rs.2500) will be provided.',
  'It will be approximate estimation, based on actual Designs & dimensions it will be changed.',
  'Fully Factory finishing Except TV Unit, Partition, Wall Elevation.',
  'Booking Advance 10%.',
];

const DEFAULT_TC_ITEMS = [
  'Payment Terms: Invoice must be paid within 25 days from the issue date.',
  'Delivery Estimate: Orders will be delivered within 45–60 business days after confirmation.',
  'Warranty: Hardware includes a standard one year warranty.',
  'Cost is inclusive of all channels, Hinges and Handles.',
  'Shipping Policy: Shipping fees may vary based on destination.',
  'The payment received corresponds to the specific items or milestones listed in this quotation.',
  'Any changes to the design or materials requested after payment will incur additional costs.',
];

// PAY_STAGES is now per-quotation — resolved inside component

const PAY_TC = [
  ['Booking Advance:', 'A non-refundable commitment fee required to initiate the project.'],
  ['Post-Design Payment:', 'Due upon final approval of 2D/3D designs. Procurement begins only after this is cleared.'],
  ['Material Procurement:', 'Covers raw materials and hardware. Vendor orders placed only after funds are credited.'],
  ['Carcass Installation:', 'Due upon completion of basic structure. Finishing works commence after this payment.'],
  ['Work Suspension:', 'Work suspended if a stage payment is delayed by more than 3 business days.'],
  ['Material Price Escalation:', 'If "Material Purchase" is deferred 15+ days, any price increase will be billed additionally.'],
  ['Storage Charges:', 'If handover is deferred, a storage fee of 1% of invoice value per week applies.'],
  ['Warranty:', 'The 6-month hardware warranty is valid only after full payment.'],
];

// ── Universal table section (rooms + new sections) ────────────
function ItemTableSection({ label, items, sno, isAccessory }) {
  if (!items || items.length === 0) return null;
  const total = isAccessory
    ? items.reduce((s, it) => s + (it.excluded ? 0 : it.nos * it.unitCost), 0)
    : items.reduce((s, it) => s + (it.excluded ? 0 : calcTotal(it)), 0); // OFF rows not counted

  return (
    <View wrap={false}>
      <View style={s.sectionRow}>
        <Text style={s.sectionLabel}>{sno ? `${sno}   ` : ''}{label.toUpperCase()}</Text>
        <Text style={s.sectionTotal}>{fmt(total)}</Text>
      </View>
      <View style={s.tableWrap}>
        <View style={s.tableHeader}>
          {isAccessory ? (
            <>
              <Text style={[s.th, { width: '38%' }]}>ITEM</Text>
              <Text style={[s.th, { width: '12%', textAlign: 'center' }]}>QTY</Text>
              <Text style={[s.th, { width: '20%', textAlign: 'right' }]}>UNIT COST (Rs.)</Text>
              <Text style={[s.th, { width: '14%', textAlign: 'right' }]}>TOTAL (Rs.)</Text>
              <Text style={[s.th, { width: '16%', paddingLeft: 4 }]}>REMARKS</Text>
            </>
          ) : (
            <>
              <Text style={[s.th, s.colName]}>PARTICULARS</Text>
              <Text style={[s.th, s.colW]}>W(in)</Text>
              <Text style={[s.th, s.colH]}>H(in)</Text>
              <Text style={[s.th, s.colNos]}>NOS</Text>
              <Text style={[s.th, s.colArea]}>AREA sft</Text>
              <Text style={[s.th, s.colType]}>TYPE</Text>
              <Text style={[s.th, s.colRate]}>RATE(Rs.)</Text>
              <Text style={[s.th, s.colDisc]}>DISC. RATE</Text>{/* ADDED */}
              <Text style={[s.th, s.colTPrice]}>TOTAL PRICE</Text>{/* ADDED */}
              <Text style={[s.th, s.colTotal]}>DISC. PRICE</Text>{/* CHANGED: TOTAL(Rs.) → DISC. PRICE */}
              <Text style={[s.th, s.colRemark]}>REMARKS</Text>
            </>
          )}
        </View>
        {items.map((item, idx) => (
          <View key={idx} style={[s.tableRow, idx % 2 === 1 && s.tableRowAlt, item.excluded && { backgroundColor: '#F3F4F6', opacity: 0.5 }]}>
            {isAccessory ? (
              <>
                <Text style={[s.td, { width: '38%' }]}>{item.name}</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>{item.nos}</Text>
                <Text style={[s.td, { width: '20%', textAlign: 'right' }]}>{(item.unitCost || 0).toLocaleString('en-IN')}</Text>
                <Text style={[s.tdBrand, { width: '14%', textAlign: 'right' }, item.excluded && { textDecoration: 'line-through', color: '#9CA3AF' }]}>{(item.nos * item.unitCost).toLocaleString('en-IN')}</Text>
                <Text style={[s.td, { width: '16%', paddingLeft: 3 }]}>{item.excluded ? 'Not included' + (item.remarks ? ' · ' : '') : ''}{item.remarks}</Text>
              </>
            ) : (
              <>
                {item.photo ? (
                <View style={[s.colName, { flexDirection: 'row', alignItems: 'center' }]}>
                  <Image src={item.photo} style={{ width: 34, height: 25, objectFit: 'cover', marginRight: 4, borderRadius: 2 }} />
                  <Text style={[s.td, { flex: 1 }]}>{item.name}</Text>
                </View>
                ) : (
                <Text style={[s.td, s.colName]}>{item.name}</Text>
                )}{/* ADDED: row photo next to the item name */}
                <Text style={[s.td, s.colW]}>{item.type !== 'FIXED' ? item.width : ''}</Text>
                <Text style={[s.td, s.colH]}>{item.type !== 'FIXED' ? item.height : ''}</Text>
                <Text style={[s.td, s.colNos]}>{item.nos}</Text>
                <Text style={[s.td, s.colArea]}>{calcArea(item) || '—'}</Text>
                <Text style={[s.td, s.colType]}>{item.type}</Text>
                {/* CHANGED (NOT deleted — deactivated): Rate is struck through when a Discounted Rate is used */}
                {false && <Text style={[s.td, s.colRate]}>{(item.unitCost || 0).toLocaleString('en-IN')}</Text>}
                <Text style={[s.td, s.colRate, (parseFloat(item.discRate) || 0) > 0 && { textDecoration: 'line-through', color: '#9CA3AF' }]}>{(item.unitCost || 0).toLocaleString('en-IN')}</Text>
                <Text style={[s.td, s.colDisc, { color: '#047857' }]}>{(parseFloat(item.discRate) || 0) > 0 ? Number(item.discRate).toLocaleString('en-IN') : '—'}</Text>{/* ADDED: Discounted Rate */}
                <Text style={[s.td, s.colTPrice, { color: '#1E3A8A', fontWeight: 'bold' }, ((parseFloat(item.discRate) || 0) > 0 || item.excluded) && { textDecoration: 'line-through', color: '#9CA3AF' }]}>{calcTotal({ ...item, discRate: 0 }).toLocaleString('en-IN')}</Text>{/* ADDED: Total Price */}
                {(true || (parseFloat(item.discRate) || 0) > 0) ? ( /* CHANGED per request: always show the price here (actual price when no discount); the “—” option below is kept but inactive */
                <Text style={[s.tdBrand, s.colTotal, item.excluded && { textDecoration: 'line-through', color: '#9CA3AF' }]}>{calcTotal(item).toLocaleString('en-IN')}</Text>
                ) : <Text style={[s.tdBrand, s.colTotal, item.excluded && { textDecoration: 'line-through', color: '#9CA3AF' }]}>{calcTotal(item).toLocaleString('en-IN')}</Text>}{/* CHANGED per request: no Discounted Rate → shows the actual price (was “—”) */}
                <Text style={[s.td, s.colRemark]}>{item.excluded ? 'Not included' + (item.remarks ? ' · ' : '') : ''}{item.remarks || ''}</Text>
              </>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

// ── Header shared across pages ────────────────────────────────
function PageHeader({ invoiceDate, smPhone, showQuotationLabel, quotationId }) {
  return (
    <>
      <View style={s.header}>
        <Image style={s.logo} src={LOGO_URL} />
        <View style={{ alignItems: 'flex-end' }}>
          {showQuotationLabel && <Text style={s.invoiceLabel}>QUOTATION #{quotationId}</Text>}
          <Text style={[s.headerMeta, { marginTop: showQuotationLabel ? 4 : 0 }]}>Date: {invoiceDate}</Text>
          {smPhone ? <Text style={s.headerMeta}>Mobile: {smPhone}</Text> : <Text style={s.headerMeta}>Mobile: 9000700930 / 910</Text>}
          <Text style={s.headerMeta}>Interior work Estimation</Text>
        </View>
      </View>
      <View style={s.brandLine} />
    </>
  );
}

export function QuotationPDF({ data }) {
  const branchInfo = getBranchDetails(data && data.site_manager_branch); // ADDED: branch-wise address + bank
  const rooms = data.rooms || {};
  const rawCd = data.ceiling_data || {};
  const isNewFormat = rawCd.ceiling || rawCd.electrical || rawCd.wooden || rawCd.marble || rawCd.general || isSectionsFormat(rawCd); // CHANGED: also False Ceiling / Granite / Lighting / custom sections
  const sections = isNewFormat ? rawCd : null;

  // Legacy ceiling fallback
  const cd = !isNewFormat ? rawCd : {};
  const plainTotal = (cd.plainArea || 0) * (cd.plainRate || 0);
  const stripTotal = (cd.stripLength || 0) * (cd.stripRate || 0);

  const totalInterior = Number(data.total_interior || 0);
  const totalCeiling  = Number(data.total_ceiling  || 0);

  // Does the ceiling / other-works actually have any values entered?
  // If not, a stored ceiling amount is treated as phantom and dropped from
  // the subtotal and grand total, so the totals match the printed line items.
  const ceilingHasValues = isNewFormat
    ? Object.values(sections || {}).some(sec => sec && sectionHasValues(sec.items, false))
    : (Number(cd.plainArea) > 0 || Number(cd.plainRate) > 0 ||
       Number(cd.stripLength) > 0 || Number(cd.stripRate) > 0 ||
       Number(cd.electricalLabour) > 0);
  const effectiveCeiling = ceilingHasValues ? totalCeiling : 0;
  const phantomCeiling   = totalCeiling - effectiveCeiling;

  const subtotal      = totalInterior + effectiveCeiling;
  const gstPercent    = Number(data.gst_percent || 0);
  const gstAmount     = Number(data.gst_amount  || 0);
  const discountPercent = Number(data.discount_percent || 0);
  const discountAmount  = Number(data.discount_amount  || 0);
  const afterDiscount   = subtotal - discountAmount;
  const grandTotal    = Number(data.grand_total  || 0) - phantomCeiling;
  // ADDED: row discounts (Discounted Rate) — display only; stored totals above are unchanged
  const rateDiscountTotal = calcRateDiscountTotal(rooms, sections);
  const showRateDisc      = rateDiscountTotal > 0;
  const grossSubtotal     = subtotal + rateDiscountTotal;
  // ADDED: discount % (auto) — row savings ÷ Subtotal (at Rate); display only
  const _discPct      = (v) => grossSubtotal > 0 ? +((v / grossSubtotal) * 100).toFixed(2) : 0;
  const rateDiscPct   = _discPct(rateDiscountTotal);
  const totalDiscPct  = _discPct(rateDiscountTotal + discountAmount);

  let tcItems = data.tc_items;
  if (typeof tcItems === 'string' && tcItems) { try { tcItems = JSON.parse(tcItems); } catch { tcItems = null; } }
  if (!Array.isArray(tcItems) || !tcItems.length) tcItems = DEFAULT_TC_ITEMS;

  let NOTES = data.note_items;
  if (typeof NOTES === 'string' && NOTES) { try { NOTES = JSON.parse(NOTES); } catch { NOTES = null; } }
  if (!Array.isArray(NOTES) || !NOTES.length) NOTES = DEFAULT_NOTES;
  let rawPayStages = data.pay_stages;
  if (typeof rawPayStages === 'string' && rawPayStages) { try { rawPayStages = JSON.parse(rawPayStages); } catch { rawPayStages = null; } }
  if (!Array.isArray(rawPayStages) || !rawPayStages.length) rawPayStages = ['Booking Advance','After Design','Material Purchase time','Carcas Installation','Doors Fitting','Handles Fitting','Finishing and Hand Over',''];
  const payStages = rawPayStages.map(r => typeof r === 'string' ? {stage:r,amount:'',notes:''} : {stage:r.stage||'',amount:r.amount||'',notes:r.notes||''});
  const smName  = data.site_manager_name        || '';
  const smDesig = data.site_manager_designation || 'Site Manager';
  const smPhone = FIXED_SM_PHONE; // CHANGED: always the two fixed numbers (was: data.site_manager_phone || '')
  const invoiceDate = dateStr(data.created_at);
  const quotationId = data.quotation_id || data.id || '';
  const validDate   = dateStr(new Date(new Date(data.created_at || Date.now()).getTime() + 30*24*60*60*1000));

  const roomEntries = Object.entries(rooms);

  return (
    <Document>
      {/* ══════════════════════════════════════════════
          PAGE 1 — QUOTATION
         ══════════════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader invoiceDate={invoiceDate} smPhone={smPhone} showQuotationLabel quotationId={quotationId} />
        {/* ADDED: current version + revised date */}
        {versionLabel(data) && (
          <View style={{ alignItems: 'flex-end', marginTop: 4, marginBottom: 2, marginRight: 30 }}>
            <Text style={{ fontSize: 7.5, fontWeight: 'bold', color: '#B45309', backgroundColor: '#FFF4E5', paddingVertical: 2, paddingHorizontal: 6, borderRadius: 2 }}>{versionLabel(data)}</Text>
          </View>
        )}

        {/* Company Details */}
        <View style={{ paddingHorizontal: 30, paddingTop: 8, paddingBottom: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: 'bold', color: C.dark }}>DEERAJ INTERIORS</Text>
          {!branchInfo && (<>
          <Text style={{ fontSize: 8, color: '#444', marginTop: 2, lineHeight: 1.4 }}>Branch 1: SECOND FLOOR, PLOT NO.119, KOMPALLY, JEEDIMETLA, GREEN PARK AVENUE, Hyderabad, Medchal Malkajgiri, Telangana, 500055</Text>
          <Text style={{ fontSize: 8, color: '#444', lineHeight: 1.4 }}>Branch 2: PAVANI ENCORE BUILDING, BESIDE NANAKRAMGUDA TOLLGATE, ABOVE RATNADEEP, 1ST FLOOR, Hyderabad, Telangana</Text>
          </>)}
          {branchInfo && <Text style={{ fontSize: 8, color: '#444', marginTop: 2, lineHeight: 1.4 }}>{branchInfo.label}: {branchInfo.address}</Text>}{/* ADDED: only the selected branch */}
          <Text style={{ fontSize: 8, color: '#444' }}>GSTIN/UIN: 36BDFPG9987H1ZY</Text>
          <Text style={{ fontSize: 8, color: '#444' }}>State Name : Telangana, Code : 36</Text>
        </View>

        {/* Client left | Site Manager right */}
        <View style={s.infoSection}>
          {/* LEFT — Client Info */}
          <View style={s.infoCol}>
            <Text style={[s.infoLabel, { marginBottom: 5 }]}>Client Information</Text>
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 55 }]}>Name</Text>
              <Text style={s.infoValue}>{data.customer_name}</Text>
            </View>
            {/* Project / Site name (Site Name / Project Name field) */}
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 55 }]}>Project</Text>
              <Text style={s.infoValue}>{data.site_name || '—'}</Text>
            </View>
            {/* Project Type (2BHK / 3BHK / 4BHK / Villa / Commercial Project / Others) */}
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 55 }]}>Project Type</Text>
              <Text style={s.infoValue}>{data.project_type || '—'}</Text>
            </View>
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 55 }]}>Phone</Text>
              <Text style={s.infoValue}>{data.customer_phone || data.mobile || '—'}</Text>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Text style={[s.infoLabel, { width: 55 }]}>Location</Text>
              <Text style={s.infoValue}>{data.location || '—'}</Text>
            </View>
          </View>

          <View style={s.infoDivider} />

          {/* RIGHT — Site Manager Info */}
          <View style={s.infoCol}>
            <Text style={[s.infoLabel, { marginBottom: 5 }]}>Site Manager Information</Text>
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 65 }]}>Name</Text>
              <Text style={s.infoValue}>{smName || '—'}</Text>
            </View>
            <View style={{ flexDirection: 'row', marginBottom: 3 }}>
              <Text style={[s.infoLabel, { width: 65 }]}>Designation</Text>
              <Text style={s.infoValue}>{smDesig}</Text>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Text style={[s.infoLabel, { width: 65 }]}>Phone</Text>
              <Text style={s.infoValue}>{smPhone || '—'}</Text>
            </View>
          </View>
        </View>

        {/* Interior Rooms — only rooms that actually have values entered */}
        {roomEntries
          .filter(([key, room]) => room && sectionHasValues(room.items, key === 'accessories'))
          .map(([key, room], i) => (
            <ItemTableSection
              key={key}
              label={room.label || key}
              items={room.items}
              sno={i + 1}
              isAccessory={key === 'accessories'}
            />
          ))
        }

        {/* Interior subtotal banner */}
        {!data.__part && (<>
        <View style={s.totalInteriorRow}>
          <Text style={s.totalInteriorLabel}>Total 1 — Interior Work</Text>
          <Text style={s.totalInteriorValue}>{fmt(totalInterior)}</Text>
        </View>
        </>)}
        {/* ADDED: separate PDF (Wood Work / Accessories) — its own subtotal banner; Other Works has no room banner */}
        {data.__part && (data.__part === 'wood' || data.__part === 'accessories') && (
        <View style={s.totalInteriorRow}>
          <Text style={s.totalInteriorLabel}>{data.__partLabel} Subtotal</Text>
          <Text style={s.totalInteriorValue}>{fmt(totalInterior)}</Text>
        </View>
        )}

        {/* ── NEW SECTIONS or legacy ceiling ── */}
        {isNewFormat ? (
          Object.entries(sections).map(([secKey, secData]) => {
            const meta = SECTION_META[secKey];
            // Only print sections that actually have values entered
            if (!secData || !sectionHasValues(secData.items, false)) return null;
            return (
              <ItemTableSection
                key={secKey}
                label={meta ? meta.label : ((secData && secData.label) || secKey)}
                items={secData.items}
                sno={null}
                isAccessory={false}
              />
            );
          })
        ) : (
          /* Legacy ceiling — only when the user actually entered ceiling values */
          (Number(cd.plainArea) > 0 || Number(cd.plainRate) > 0 ||
           Number(cd.stripLength) > 0 || Number(cd.stripRate) > 0 ||
           Number(cd.electricalLabour) > 0) ? (
          <>
            <View style={[s.sectionRow, { marginTop: 10 }]}>
              <Text style={s.sectionLabel}>Ceiling work Estimation</Text>
              <Text style={s.sectionTotal}>{fmt(totalCeiling)}</Text>
            </View>
            <View style={s.tableWrap}>
              <View style={s.tableHeader}>
                <Text style={[s.th, { flex: 2 }]}>PARTICULARS</Text>
                <Text style={[s.th, { width: '12%', textAlign: 'center' }]}>QTY/AREA</Text>
                <Text style={[s.th, { width: '12%', textAlign: 'center' }]}>RATE</Text>
                <Text style={[s.th, { width: '16%', textAlign: 'right' }]}>AMOUNT (Rs.)</Text>
                <Text style={[s.th, { width: '20%', paddingLeft: 4 }]}>REMARKS</Text>
              </View>
              {(Number(cd.plainArea) > 0 || Number(cd.plainRate) > 0) && (
              <View style={s.tableRow}>
                <Text style={[s.td, { flex: 2 }]}>Plain Area</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>{cd.plainArea} sft</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>{cd.plainRate}</Text>
                <Text style={[s.tdBrand, { width: '16%', textAlign: 'right' }]}>{plainTotal.toLocaleString('en-IN')}</Text>
                <Text style={[s.td, { width: '20%', paddingLeft: 4 }]}>Incl. 2 cot Putti & Painting</Text>
              </View>
              )}
              {(Number(cd.stripLength) > 0 || Number(cd.stripRate) > 0) && (
              <View style={[s.tableRow, s.tableRowAlt]}>
                <Text style={[s.td, { flex: 2 }]}>Strip Light Cutting</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>{cd.stripLength} ft</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>{cd.stripRate}</Text>
                <Text style={[s.tdBrand, { width: '16%', textAlign: 'right' }]}>{stripTotal.toLocaleString('en-IN')}</Text>
                <Text style={[s.td, { width: '20%', paddingLeft: 4 }]}></Text>
              </View>
              )}
              {Number(cd.electricalLabour) > 0 && (
              <View style={s.tableRow}>
                <Text style={[s.td, { flex: 2 }]}>Electrical Labour Charges</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>—</Text>
                <Text style={[s.td, { width: '12%', textAlign: 'center' }]}>—</Text>
                <Text style={[s.tdBrand, { width: '16%', textAlign: 'right' }]}>{(cd.electricalLabour || 0).toLocaleString('en-IN')}</Text>
                <Text style={[s.td, { width: '20%', paddingLeft: 4 }]}></Text>
              </View>
              )}
            </View>
          </>
          ) : null
        )}

        {/* Subtotal / GST / Grand Total */}
        <View style={[s.tableWrap, { marginTop: 10, borderWidth: 0.5, borderColor: C.border, borderRadius: 2 }]}>
          {!showRateDisc && (<>
          <View style={s.subtotalRow}>
            <Text style={s.subtotalLabel}>Subtotal</Text>
            <Text style={s.subtotalValue}>{fmt(subtotal)}</Text>
          </View>
          {discountAmount > 0 && (
            <View style={[s.subtotalRow, { backgroundColor: '#F0FDF4' }]}>
              <Text style={[s.subtotalLabel, { color: '#065F46', fontWeight: 'bold' }]}>Discount{discountPercent > 0 ? ` (${discountPercent}%)` : ''}</Text>
              <Text style={[s.subtotalValue, { color: '#065F46' }]}>- {fmt(discountAmount)}</Text>
            </View>
          )}
          {discountAmount > 0 && (
            <View style={s.subtotalRow}>
              <Text style={s.subtotalLabel}>After Discount</Text>
              <Text style={s.subtotalValue}>{fmt(afterDiscount)}</Text>
            </View>
          )}
          </>)}
          {/* ADDED: with Discounted Rates — Subtotal at Rate, all discounts in the Discount row */}
          {showRateDisc && (<>
          <View style={s.subtotalRow}>
            <Text style={s.subtotalLabel}>Subtotal (at Rate)</Text>
            <Text style={s.subtotalValue}>{fmt(grossSubtotal)}</Text>
          </View>
          <View style={[s.subtotalRow, { backgroundColor: '#F0FDF4' }]}>
            <View>
              <Text style={[s.subtotalLabel, { color: '#065F46', fontWeight: 'bold' }]}>Discount  <Text style={{ backgroundColor: '#065F46', color: '#FFFFFF' }}> {totalDiscPct}% </Text>{discountPercent > 0 ? ` (${discountPercent}% extra)` : ''}</Text>
              <Text style={[s.subtotalLabel, { color: '#065F46', fontSize: 6.5, marginTop: 1 }]}>Discounted Rate savings {fmt(rateDiscountTotal)} ({rateDiscPct}%){discountAmount > 0 ? ` + Extra discount ${discountPercent > 0 ? discountPercent + '% ' : ''}${fmt(discountAmount)}` : ''}</Text>
            </View>
            <Text style={[s.subtotalValue, { color: '#065F46' }]}>- {fmt(rateDiscountTotal + discountAmount)}</Text>
          </View>
          <View style={s.subtotalRow}>
            <Text style={s.subtotalLabel}>After Discount</Text>
            <Text style={s.subtotalValue}>{fmt(afterDiscount)}</Text>
          </View>
          </>)}
          {gstPercent > 0 && (
            <View style={s.gstRow}>
              <Text style={s.gstLabel}>GST ({gstPercent}%)</Text>
              <Text style={s.gstValue}>+ {fmt(gstAmount)}</Text>
            </View>
          )}
          <View style={s.grandTotalRow}>
            <Text style={s.grandLabel}>GRAND TOTAL{gstPercent > 0 ? ` (incl. ${gstPercent}% GST)` : ''}</Text>
            <Text style={s.grandValue}>{fmt(grandTotal)}</Text>
          </View>
        </View>

        {/* ADDED: Revision History — all versions with changed date, who changed, reason and grand total */}
        {hasVersions(data) && (
          <View wrap={false} style={{ marginTop: 10, marginHorizontal: 16, borderWidth: 0.5, borderColor: '#E0E0E0' }}>
            <Text style={{ backgroundColor: '#1A1A1A', color: '#FFFFFF', fontSize: 7.5, fontWeight: 'bold', letterSpacing: 1, paddingVertical: 4, paddingHorizontal: 6 }}>REVISION HISTORY</Text>
            <View style={{ flexDirection: 'row', backgroundColor: '#F4F4F4', paddingVertical: 3, paddingHorizontal: 6 }}>
              {[['VERSION','13%'],['DATE','15%'],['CHANGED BY','18%'],['REASON','34%'],['GRAND TOTAL','20%']].map(([h,w], i) => (
                <Text key={h} style={{ width: w, fontSize: 6.5, fontWeight: 'bold', color: '#555', textAlign: i === 4 ? 'right' : 'left' }}>{h}</Text>))}
            </View>
            {data.version_history.map((v, i) => {
              const cur = i === data.version_history.length - 1;
              const st = { fontSize: 7, color: '#333', fontWeight: cur ? 'bold' : 'normal' };
              return (
                <View key={i} style={{ flexDirection: 'row', paddingVertical: 3, paddingHorizontal: 6, borderTopWidth: 0.5, borderTopColor: '#EEEEEE', backgroundColor: cur ? '#FFF8EC' : '#FFFFFF' }}>
                  <Text style={[st, { width: '13%' }]}>V{v.version}{cur ? ' (current)' : ''}</Text>
                  <Text style={[st, { width: '15%' }]}>{fmtVDate(v.date)}</Text>
                  <Text style={[st, { width: '18%' }]}>{v.by || '—'}{i === 0 ? ' (created)' : ''}</Text>
                  <Text style={[st, { width: '34%' }]}>{v.reason || '—'}</Text>
                  <Text style={[st, { width: '20%', textAlign: 'right' }]}>{fmtVAmt(v.total)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Notes */}
        <View style={s.notesSection}>
          <Text style={s.notesTitle}>NOTE:</Text>
          {NOTES.map((n, i) => <Text key={i} style={s.noteText}>{i + 1}.  {n}</Text>)}
        </View>

        {/* Keep the whole Bank Details box on ONE page (moves to next page if it doesn't fit) */}
        <View wrap={false}>
        {/* Bank Details */}
        <View style={{ marginTop: 10, borderWidth: 0.5, borderColor: C.border, borderRadius: 2, padding: '8 12' }}>
          <Text style={{ fontSize: 8, fontWeight: 'bold', color: C.dark, marginBottom: 2 }}>BANK DETAILS</Text>
          {!(branchInfo && branchInfo.bank) && (<>
          <Text style={{ fontSize: 7.5, color: '#444', lineHeight: 1.4 }}>Deeraj Interiors</Text>
          <Text style={{ fontSize: 7.5, color: '#444' }}>Account Number : 4623 0400 0001 80</Text>
          <Text style={{ fontSize: 7.5, color: '#444' }}>Bank of Baroda — Kompally Branch</Text>
          <Text style={{ fontSize: 7.5, color: '#444' }}>IFSC : 500012040</Text>
          </>)}
          {branchInfo && branchInfo.bank && branchInfo.bank.map((l, i) => <Text key={i} style={{ fontSize: 7.5, color: '#444', lineHeight: 1.4 }}>{l}</Text>)}{/* ADDED: branch bank account */}
        </View>
        </View>

        {/* Signatures */}
        <View style={s.signSection}>
          <View style={s.signBlock}>
            <View style={{ height: 28 }} />
            <View style={s.signLine} />
            <Text style={s.signName}>{data.customer_name}</Text>
            <Text style={s.signLabel}>CUSTOMER SIGN</Text>
          </View>
          <View style={s.signBlock}>
            <View style={{ height: 28 }} />
            <View style={s.signLine} />
            <Text style={s.signName}>{smName || 'Site Manager'}</Text>
            <Text style={s.signLabel}>{smDesig.toUpperCase()}</Text>
          </View>
        </View>

        <View style={s.footerLine} />
        <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>

      {/* ══════════════════════════════════════════════
          PAGE 2 — TERMS & CONDITIONS
         ══════════════════════════════════════════════ */}
      <Page size="A4" style={s.tcPage}>
        <PageHeader invoiceDate={invoiceDate} smPhone={smPhone} showQuotationLabel={false} />
        <View style={{ padding: '20 0 0 0' }}>
          <Text style={s.tcTitle}>TERMS AND CONDITIONS</Text>
          <View style={s.tcBox}>
            {tcItems.map((t, i) => (
              <View key={i} style={{ flexDirection: 'row', marginBottom: 4 }}>
                <Text style={s.tcBullet}>•  </Text>
                <Text style={s.tcItem}>{t}</Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', marginBottom: 4 }}>
              <Text style={s.tcBullet}>•  </Text>
              <Text style={s.tcItem}>Quotation Validity: This quotation remains valid until {validDate}.</Text>
            </View>
          </View>
          <View style={[s.signSection, { marginTop: 36 }]}>
            <View style={s.signBlock}>
              <Text style={[s.signLabel, { marginBottom: 28 }]}>Prepared By</Text>
              <View style={s.signLine} />
              <Text style={s.signName}>{smName || 'Site Manager'}</Text>
              <Text style={s.signLabel}>{smDesig}</Text>
            </View>
            <View style={s.signBlock}>
              <Text style={[s.signLabel, { marginBottom: 28 }]}>Customer Sign</Text>
              <View style={s.signLine} />
              <Text style={s.signName}>{data.customer_name}</Text>
              <Text style={s.signLabel}>Customer</Text>
            </View>
          </View>
        </View>
        <View style={s.footerLine} />
        <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>

      {/* ══════════════════════════════════════════════
          PAGE 3 — PAYMENT SCHEDULE
         ══════════════════════════════════════════════ */}
      {/* ADDED: payment schedule pages are only in the full quotation, not in the separate PDFs */}
      {!data.__part && (<>
      <Page size="A4" style={s.tcPage}>
        <PageHeader invoiceDate={invoiceDate} smPhone={smPhone} showQuotationLabel={false} />
        <View style={{ padding: '20 0 0 0' }}>
          <Text style={s.payTitle}>STAGE WISE PAYMENT SCHEDULE</Text>
          <View style={{ borderWidth: 0.5, borderColor: C.border, borderRadius: 2 }}>
            <View style={s.tableHeader}>
              {['Payment Stages','Payment Amt','Payment Date','Paid Amt','Paid Date','Payment Type','Payment Details','Received By'].map(h => (
                <Text key={h} style={[s.payTh, { flex: 1 }]}>{h}</Text>
              ))}
            </View>
            {payStages.map((row, i) => (
              <View key={i} style={[{ flexDirection: 'row', backgroundColor: i % 2 === 1 ? C.rowAlt : C.white }]}>
                <Text style={[s.payTd, { flex: 1.2, fontWeight: row.stage ? 'bold' : 'normal' }]}>{row.stage||''}</Text>
                <Text style={[s.payTd, { flex: 1, color: row.amount ? C.brand : '#AAA', fontWeight: row.amount ? 'bold' : 'normal' }]}>{row.amount ? `Rs. ${Number(row.amount).toLocaleString('en-IN')}` : ''}</Text>
                <Text style={[s.payTd, { flex: 1 }]}> </Text>
                <Text style={[s.payTd, { flex: 1 }]}> </Text>
                <Text style={[s.payTd, { flex: 1 }]}> </Text>
                <Text style={[s.payTd, { flex: 1 }]}> </Text>
                <Text style={[s.payTd, { flex: 1.5 }]}>{row.notes||''}</Text>
                <Text style={[s.payTd, { flex: 1 }]}> </Text>
              </View>
            ))}
          </View>
        </View>
        <View style={s.footerLine} />
        <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>

      {/* ══════════════════════════════════════════════
          PAGE 4 — PAYMENT T&C
         ══════════════════════════════════════════════ */}
      <Page size="A4" style={s.tcPage}>
        <PageHeader invoiceDate={invoiceDate} smPhone={smPhone} showQuotationLabel={false} />
        <View style={{ padding: '20 0 0 0' }}>
          <Text style={s.tcTitle}>Stage Wise Payment — Terms & Conditions</Text>
          {PAY_TC.map(([bold, rest], i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: 6 }}>
              <Text style={s.tcBullet}>•  </Text>
              <Text style={s.tcItem}><Text style={{ fontWeight: 'bold', color: C.dark }}>{bold} </Text>{rest}</Text>
            </View>
          ))}
          <View style={[s.signSection, { marginTop: 36 }]}>
            <View style={s.signBlock}>
              <Text style={[s.signLabel, { marginBottom: 28 }]}>Prepared By</Text>
              <View style={s.signLine} />
              <Text style={s.signName}>{smName || 'Site Manager'}</Text>
              <Text style={s.signLabel}>{smDesig}</Text>
            </View>
            <View style={s.signBlock}>
              <Text style={[s.signLabel, { marginBottom: 28 }]}>Customer Sign</Text>
              <View style={s.signLine} />
              <Text style={s.signName}>{data.customer_name}</Text>
              <Text style={s.signLabel}>Customer</Text>
            </View>
          </View>
        </View>
        <View style={s.footerLine} />
        <Text style={s.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>
      </>)}{/* ADDED: end of full-quotation-only payment pages */}
    </Document>
  );
}
