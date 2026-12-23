import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { showQuotationSavedPopup } from '../utils/savedPopup';
import { showMissingFieldsPopup } from '../utils/savedPopup';
import toast from 'react-hot-toast';
import { DEFAULT_ROOMS, calcArea, calcTotal, calcRoomTotal } from '../utils/roomData';
import ProjectManagement from '../components/ProjectManagement';
import { RowPhotoCell } from '../components/RowPhoto'; // ADDED: row photo
import './QuotationForm.css';
import QuickAddChips, { AddNameInline } from '../components/QuickAddChips'; // ADDED: empty start + quick add
import { CUSTOM_SERVICE, newServiceKey } from '../utils/interiorServices'; // ADDED: custom services
import { SERVICE_DEFS, SERVICE_KEYS, isServiceKey, QUICK_ROOMS, QUICK_OTHER, QUICK_SERVICES, blankRoom, blankAccessories, blankSection, insertRoom, insertSection } from '../utils/interiorServices'; // ADDED: Interior Services

// ADDED: Particulars box — text wraps and the box grows taller (instead of being cut off)
function NameBox({ value, onChange }) {
  const ref = useRef(null);
  const fit = () => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = (el.scrollHeight + el.offsetHeight - el.clientHeight) + 'px'; };
  useEffect(() => { fit(); });
  return (
    <textarea ref={ref} rows={1} className="cell-input name-box" value={value || ''}
      onChange={e => { onChange({ target: { value: e.target.value.replace(/\n/g, ' ') } }); }}
      onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
      onInput={fit} />
  );
}


const DEFAULT_TC = [
  'Payment Terms: Invoice must be paid within 25 days from the issue date.',
  'Delivery Estimate: Orders will be delivered within 45–60 business days after confirmation.',
  'Warranty: Hardware includes a standard one year warranty.',
  'Cost is inclusive of all channels, Hinges and Handles.',
  'Shipping Policy: Shipping fees may vary based on destination.',
  'The payment received corresponds to the specific items or milestones listed in this quotation.',
  'Any changes to the design or materials requested after payment will incur additional costs.',
];

// ADDED: Site Manager phone is fixed — these two numbers are always used (not editable)
const FIXED_SM_PHONE = '9000700930, 7207700930';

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

const DEFAULT_PAY_STAGES = [
  { stage: 'Booking Advance',          paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'After Design',             paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'Material Purchase time',   paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'Carcas Installation',      paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'Doors Fitting',            paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'Handles Fitting',          paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
  { stage: 'Finishing and Hand Over',  paymentAmount: '', paymentDate: '', paidAmount: '', paidDate: '', paymentType: '', paymentDetails: '', receivedBy: '' },
];

const SECTION_ICONS = {
  electrical: '⚡', wooden: '🪵', marble: '🪨', general: '📦'
};
const SECTION_COLORS = {
  electrical: '#F59E0B', wooden: '#92400E', marble: '#64748B', general: '#14B8A6'
};
// ADDED: Interior Services icons/colours
SERVICE_KEYS.forEach(k => { SECTION_ICONS[k] = SERVICE_DEFS[k].icon; SECTION_COLORS[k] = SERVICE_DEFS[k].color; });
// ADDED (per request): new quotation starts EMPTY — no default rooms / sections; create with ＋ Add or quick chips
const START_EMPTY = true;

const ROOM_ICONS = {
  mbr: '🛏', cbr: '🛏', hall: '🛋', dining: '🍽', kitchen: '🍳', accessories: '🔧'
};

const ROOM_COLORS = ['#8B5CF6','#3B82F6','#10B981','#F59E0B','#EF4444','#C9A84C','#EC4899','#06B6D4','#84CC16','#F97316'];

const newTableRow = () => ({ name: '', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' });

const INITIAL_SECTIONS = {
  electrical: {
    label: 'Electrical Accessories', badge: '⚡ Electrical', badgeClass: 'electrical-badge', sectionNum: '05',
    items: [
      { name: 'Switch Board', width: 0, height: 0, nos: 0, type: 'FIXED', unitCost: 0, remarks: '' },
      { name: 'Wiring (per sft)', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' },
    ]
  },
  wooden: {
    label: 'Wooden Accessories', badge: '🪵 Wooden', badgeClass: 'wooden-badge', sectionNum: '06',
    items: [
      { name: 'Wooden Panel', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' },
      { name: 'Door Frame', width: 0, height: 0, nos: 0, type: 'FRAME', unitCost: 0, remarks: '' },
    ]
  },
  marble: {
    label: 'Marble & Plumbing', badge: '🪨 Marble', badgeClass: 'marble-badge', sectionNum: '07',
    items: [
      { name: 'Marble Flooring', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' },
      { name: 'Plumbing Work', width: 0, height: 0, nos: 0, type: 'FIXED', unitCost: 0, remarks: '' },
    ]
  },
  general: {
    label: 'General', badge: '📦 General', badgeClass: 'general-badge', sectionNum: '08',
    items: [
      { name: 'Miscellaneous', width: 0, height: 0, nos: 0, type: 'FIXED', unitCost: 0, remarks: '' },
    ]
  }
};

// Convert File to base64
const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result); // includes data:...;base64, prefix
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

// Allow decimal typing: store raw string, parse only on blur
function NumInput({ value, onChange, className, placeholder }) {
  const [raw, setRaw] = React.useState(value === 0 ? '' : String(value ?? ''));
  React.useEffect(() => {
    setRaw(v => {
      const parsed = parseFloat(v);
      if (!isNaN(parsed) && parsed === value) return v; // keep user's text
      if (value === 0 || value === '' || value === null || value === undefined) return '';
      return String(value);
    });
  }, [value]);
  return (
    <input
      type="text"
      inputMode="decimal"
      className={className}
      placeholder={placeholder}
      value={raw}
      onChange={e => {
        const v = e.target.value;
        if (/^-?\d*\.?\d*$/.test(v)) {
          setRaw(v);
          const n = parseFloat(v);
          if (!isNaN(n)) onChange(n);
          else onChange(0); // empty or partial → 0
        }
      }}
      onBlur={e => {
        const n = parseFloat(e.target.value);
        const final = isNaN(n) ? 0 : n;
        setRaw(final === 0 ? '' : String(final));
        onChange(final);
      }}
    />
  );
}

// ── ROW ON/OFF TOGGLE (room items): OFF = row stays in the quotation but is NOT counted in totals ──
const IncludeToggle = ({ on, onChange }) => (
  <button type="button" onClick={() => onChange(!on)}
    title={on ? 'Included in total — click to exclude this row' : 'NOT included in total — click to include this row'}
    style={{ width: 34, height: 18, minHeight: 18, maxHeight: 18, flexShrink: 0, borderRadius: 9, border: 'none', padding: 2, cursor: 'pointer', verticalAlign: 'middle',
      marginRight: 6, display: 'inline-flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start',
      background: on ? '#10B981' : '#D1D5DB', transition: 'all .15s' }}>
    <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.25)' }} />
  </button>
);
const OFF_ROW_STYLE = { opacity: 0.45, background: '#F3F4F6' };

function RoomItemTableWithRemove({ items, onUpdate, onRemove }) {
  return (
    <div className="item-table-wrap">
      <table className="item-table">
        <thead>
          <tr>
            <th>Particulars</th><th>W (in)</th><th>H (in)</th><th>Nos</th>
            <th>Area sft</th><th>Type</th><th>Rate (₹)</th><th className="disc-th">Discounted Rate (₹)</th>{/* ADDED */}<th className="tp-th">Total Price (₹)</th><th>Discounted Price (₹)</th>{/* CHANGED: Total → Discounted Price; ADDED Total Price */}<th>Remarks</th><th>Photo</th>{/* ADDED: row photo */}<th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const isSft = item.type === 'SFT';
            return (
            <tr key={idx} className="item-row" style={item.excluded ? OFF_ROW_STYLE : undefined}>
              <td>{false && <input className="cell-input" value={item.name} onChange={e => onUpdate(idx, 'name', e.target.value)} />}<NameBox value={item.name} onChange={e => onUpdate(idx, 'name', e.target.value)} />{/* CHANGED: Particulars box grows in height so the full name is visible */}</td>
              <td>{isSft ? <span style={{color:'#bbb',fontSize:12}}>—</span> : <NumInput className="cell-input num" value={item.width}    onChange={v => onUpdate(idx, 'width',    v)} />}</td>
              <td>{isSft ? <span style={{color:'#bbb',fontSize:12}}>—</span> : <NumInput className="cell-input num" value={item.height}   onChange={v => onUpdate(idx, 'height',   v)} />}</td>
              <td><NumInput className="cell-input num" value={item.nos}      onChange={v => onUpdate(idx, 'nos',      v)} /></td>
              <td className="calc-cell" style={{color: calcArea(item) > 0 ? '#E8471C' : '#aaa', fontWeight: calcArea(item) > 0 ? 600 : 400}}>
                {isSft
                  ? <NumInput className="cell-input num" value={item.sft} onChange={v => onUpdate(idx, 'sft', v)} placeholder="SFT" />
                  : (item.type === 'FIXED' ? 'Fixed' : calcArea(item) > 0 ? calcArea(item) : '—')}
              </td>
              <td>
                <select className="cell-select" value={item.type} onChange={e => onUpdate(idx, 'type', e.target.value)}>
                  {['Box','Frame','Panneling','Glass','SFT','Profile With Glass','Profile With Mirrors','Drawer','Sliding Kit','Others'].map(t => <option key={t}>{t}</option>)}
                </select>
              </td>
              <td><NumInput className="cell-input num" value={item.unitCost} onChange={v => onUpdate(idx, 'unitCost', v)} /></td>
              {/* ADDED: Discounted Rate — when entered, Total = Area × Discounted Rate (Rate shows struck through) */}
              <td className={'disc-cell' + ((parseFloat(item.discRate) || 0) > 0 ? ' disc-on' : '')}>
                <NumInput className="cell-input num disc-input" value={item.discRate || 0} onChange={v => onUpdate(idx, 'discRate', v)} placeholder="—" />
                {(parseFloat(item.discRate) || 0) > 0 && (parseFloat(item.unitCost) || 0) > (parseFloat(item.discRate) || 0) && (
                  <span className="disc-save">save ₹{((parseFloat(item.unitCost) || 0) - (parseFloat(item.discRate) || 0)).toLocaleString('en-IN')}</span>)}
              </td>
              {/* ADDED: Total Price = Area × Rate (before discount) */}
              <td className={'tp-cell' + ((parseFloat(item.discRate) || 0) > 0 ? ' tp-struck' : '') + (item.excluded ? ' tp-off' : '')}>₹{calcTotal({ ...item, discRate: 0 }).toLocaleString('en-IN')}
                {(parseFloat(item.discRate) || 0) > 0 && calcTotal({ ...item, discRate: 0 }) > calcTotal(item) && <span className="tp-save">save ₹{(Math.round((calcTotal({ ...item, discRate: 0 }) - calcTotal(item)) * 100) / 100).toLocaleString('en-IN')}</span>}
              </td>
              {/* ADDED: Discounted Price — existing Total cell shown when a Discounted Rate is entered, otherwise “—” (row still counted in totals) */}
              {(true || (parseFloat(item.discRate) || 0) > 0) ? ( /* CHANGED per request: always show the price here (actual price when no discount); the “—” option below is kept but inactive */
              <td className="total-cell" style={item.excluded ? { textDecoration: 'line-through' } : undefined}>₹{calcTotal(item).toLocaleString('en-IN')}</td>
              ) : <td className="total-cell" style={item.excluded ? { textDecoration: 'line-through' } : undefined}>₹{calcTotal(item).toLocaleString('en-IN')}</td>}{/* CHANGED per request: no Discounted Rate → shows the actual price (was “—”) */}
              <td><input className="cell-input" value={item.remarks} onChange={e => onUpdate(idx, 'remarks', e.target.value)} /></td>
              <RowPhotoCell value={item.photo} onChange={v => onUpdate(idx, 'photo', v)} />{/* ADDED: row photo (e.g. TV unit) */}
              <td style={{ whiteSpace: 'nowrap' }}><IncludeToggle on={!item.excluded} onChange={v => onUpdate(idx, 'excluded', !v)} /><button type="button" className="btn-remove" onClick={() => onRemove(idx)}>✕</button></td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SectionTable({ items, onUpdate, onRemove }) {
  return (
    <div className="item-table-wrap">
      <table className="item-table">
        <thead>
          <tr>
            <th>Particulars</th><th>W (in)</th><th>H (in)</th><th>Nos</th>
            <th>Area sft</th><th>Type</th><th>Rate (₹)</th><th className="disc-th">Discounted Rate (₹)</th>{/* ADDED */}<th className="tp-th">Total Price (₹)</th><th>Discounted Price (₹)</th>{/* CHANGED: Total → Discounted Price; ADDED Total Price */}<th>Remarks</th><th>Photo</th>{/* ADDED: row photo */}<th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const total = calcTotal(item);
            const isSft = item.type === 'SFT';
            const _w = parseFloat(item.width) || 0, _h = parseFloat(item.height) || 0, _n = parseFloat(item.nos) || 0;
            const whArea = (item.type !== 'FIXED' && _w && _h && _n) ? parseFloat(((_w * _h * _n) / 144).toFixed(2)) : 0;
            return (
              <tr key={idx} className="item-row">
                <td>{false && <input className="cell-input" value={item.name} onChange={e => onUpdate(idx, 'name', e.target.value)} />}<NameBox value={item.name} onChange={e => onUpdate(idx, 'name', e.target.value)} />{/* CHANGED: Particulars box grows in height so the full name is visible */}</td>
                <td>{isSft ? <span style={{color:'#bbb',fontSize:12}}>—</span> : <NumInput className="cell-input num" value={item.width}    onChange={v => onUpdate(idx, 'width',    v)} placeholder="W" />}</td>
                <td>{isSft ? <span style={{color:'#bbb',fontSize:12}}>—</span> : <NumInput className="cell-input num" value={item.height}   onChange={v => onUpdate(idx, 'height',   v)} placeholder="H" />}</td>
                <td><NumInput className="cell-input num" value={item.nos}      onChange={v => onUpdate(idx, 'nos',      v)} placeholder="Nos" /></td>
                <td className="calc-cell" style={{color: calcArea(item) > 0 ? '#E8471C' : '#aaa', fontWeight: calcArea(item) > 0 ? 600 : 400}}>
                  {item.type === 'FIXED'
                    ? 'Fixed'
                    : <NumInput className="cell-input num" value={item.sft} onChange={v => onUpdate(idx, 'sft', v)} placeholder={whArea > 0 ? String(whArea) : 'SFT'} />}
                </td>
                <td>
                  <select className="cell-select" value={item.type} onChange={e => onUpdate(idx, 'type', e.target.value)}>
                    {['BOX','FRAME','PANELLING','GLASS','SFT','FIXED','PROFILE WITH MIRROR','PROFILE WITH GLASS','DRAWERS','SLIDING KIT'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </td>
                <td><NumInput className="cell-input num" value={item.unitCost} onChange={v => onUpdate(idx, 'unitCost', v)} placeholder="Rate" /></td>
                {/* ADDED: Discounted Rate — when entered, Total = Area × Discounted Rate (Rate shows struck through) */}
                <td className={'disc-cell' + ((parseFloat(item.discRate) || 0) > 0 ? ' disc-on' : '')}>
                  <NumInput className="cell-input num disc-input" value={item.discRate || 0} onChange={v => onUpdate(idx, 'discRate', v)} placeholder="—" />
                  {(parseFloat(item.discRate) || 0) > 0 && (parseFloat(item.unitCost) || 0) > (parseFloat(item.discRate) || 0) && (
                    <span className="disc-save">save ₹{((parseFloat(item.unitCost) || 0) - (parseFloat(item.discRate) || 0)).toLocaleString('en-IN')}</span>)}
                </td>
                {/* ADDED: Total Price = Area × Rate (before discount) */}
                <td className={'tp-cell' + ((parseFloat(item.discRate) || 0) > 0 ? ' tp-struck' : '') + (item.excluded ? ' tp-off' : '')}>₹{calcTotal({ ...item, discRate: 0 }).toLocaleString('en-IN')}
                  {(parseFloat(item.discRate) || 0) > 0 && calcTotal({ ...item, discRate: 0 }) > total && <span className="tp-save">save ₹{(Math.round((calcTotal({ ...item, discRate: 0 }) - total) * 100) / 100).toLocaleString('en-IN')}</span>}
                </td>
                {/* ADDED: Discounted Price — existing Total cell shown when a Discounted Rate is entered, otherwise “—” (row still counted in totals) */}
                {(true || (parseFloat(item.discRate) || 0) > 0) ? ( /* CHANGED per request: always show the price here (actual price when no discount); the “—” option below is kept but inactive */
                <td className="total-cell">₹{total.toLocaleString('en-IN')}</td>
                ) : <td className="total-cell">₹{total.toLocaleString('en-IN')}</td>}{/* CHANGED per request: no Discounted Rate → shows the actual price (was “—”) */}
                <td><input className="cell-input" value={item.remarks} onChange={e => onUpdate(idx, 'remarks', e.target.value)} /></td>
                <RowPhotoCell value={item.photo} onChange={v => onUpdate(idx, 'photo', v)} />{/* ADDED: row photo (e.g. TV unit) */}
                <td><button type="button" className="btn-remove" onClick={() => onRemove(idx)}>✕</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}


const LOGO_URL_PAY = 'https://img1.wsimg.com/isteam/ip/e7e3142b-3f26-4173-bc29-b2315178edb8/DI%20logo%20(2).png/:/rs=w:559,h:192,cg:true,m/cr=w:559,h:192/qt=q:95';

const PAYMENT_TC = [
  ['Booking Advance:', 'A non-refundable commitment fee required to initiate the project and secure the design slot.'],
  ['Post-Design Payment:', 'Due immediately upon final approval of 2D/3D designs. Procurement of materials will only begin once this stage is cleared.'],
  ['Material Procurement:', 'This payment covers the cost of raw materials and hardware. Orders with vendors will be placed only after the funds are credited.'],
  ['Carcass Installation:', 'Due upon completion of the basic structure at the site. Finishing works (shutters, laminates, handles) will commence only after this payment.'],
  ['Work Suspension:', 'Work will be automatically suspended if a stage payment is delayed by more than 3 business days. The 45-day delivery commitment will be extended by the total number of days the payment was delayed.'],
  ['Material Price Escalation:', 'If a payment for "Material Purchase" is deferred by more than 15 days, any increase in the market price of raw materials (plywood, laminates, hardware) will be billed as an additional cost to the client.'],
  ['Storage Charges:', 'If the "Carcass Installation" or "Final Handover" payment is deferred and the finished goods must be held in the warehouse, a storage fee of 1% of the invoice value per week will apply.'],
  ['Rescheduling Fee:', 'Restarting a project after a payment delay of more than 30 days may incur a "Rescheduling Fee" to re-mobilize labor and installers who were moved to other active sites.'],
  ['Quotation Validity:', 'Prices are locked until the date specified; however, the delivery timeline is contingent on timely site access and payments.'],
  ['Warranty:', 'The 6-month hardware warranty is valid only if the project has been paid for in full. It does not cover damage due to water leakage or structural moisture at the site.'],
  ['Shipping & Handling:', 'Delivery estimates are based on standard site conditions. Any special requirements (e.g., manual lifting to high floors without elevator access) will incur extra charges.'],
];

const PAY_COLS = [
  { key: 'paymentAmount',  label: 'Payment\nAmnt',    type: 'number', flex: 1   },
  { key: 'paymentDate',    label: 'Payment\nDate',    type: 'date',   flex: 1.1 },
  { key: 'paidAmount',     label: 'Paid\nAmnt',       type: 'number', flex: 1   },
  { key: 'paidDate',       label: 'Paid\nDate',       type: 'date',   flex: 1.1 },
  { key: 'paymentType',    label: 'Payment\nType',    type: 'text',   flex: 1   },
  { key: 'paymentDetails', label: 'Payment\nDetails', type: 'text',   flex: 1.5 },
  { key: 'receivedBy',     label: 'Received\nBy',     type: 'text',   flex: 1   },
];

/* px widths for each col (stage col fixed 140px, rest share remaining) */
const STAGE_W   = 150;
const COL_WIDTHS = { paymentAmount:90, paymentDate:88, paidAmount:78, paidDate:88, paymentType:82, paymentDetails:110, receivedBy:82 };
const TOTAL_W    = STAGE_W + Object.values(COL_WIDTHS).reduce((a,b)=>a+b,0) + 28; // 28 for remove col

const C_PDF = { brand:'#E8471C', dark:'#1A1A1A', gray:'#666', border:'#DDDDDD', white:'#fff', rowAlt:'#FAFAFA', lightBg:'#F5F5F5' };

const cellBase = { border:'none', background:'transparent', fontFamily:'Arial,sans-serif', fontSize:11, color:C_PDF.dark, outline:'none', padding:'6px 6px', width:'100%', boxSizing:'border-box' };

function PaymentModal({ payStages, setPayStages, onClose, clientName, smName }) {
  const overlayRef = React.useRef(null);

  const update = (idx, key, val) =>
    setPayStages(prev => prev.map((r, i) => i === idx ? { ...r, [key]: val } : r));

  const addRow = () =>
    setPayStages(prev => [...prev, { stage:'', paymentAmount:'', paymentDate:'', paidAmount:'', paidDate:'', paymentType:'', paymentDetails:'', receivedBy:'' }]);

  const removeRow = (idx) =>
    setPayStages(prev => prev.filter((_, i) => i !== idx));

  const today = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });

  return (
    <div
      ref={overlayRef}
      onClick={e => e.target === overlayRef.current && onClose()}
      style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', zIndex:9999, display:'flex', alignItems:'flex-start', justifyContent:'center', overflowY:'auto', padding:'24px 12px' }}
    >
      <div style={{ background:C_PDF.white, borderRadius:4, width:'100%', maxWidth: TOTAL_W + 80, boxShadow:'0 20px 60px rgba(0,0,0,0.4)', fontFamily:'Arial,sans-serif', overflow:'hidden' }}>

        {/* ── PDF PAGE HEADER — exactly like PDF ── */}
        <div style={{ padding:'14px 30px 10px', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${C_PDF.border}`, background:C_PDF.white }}>
          <div>
            <div style={{ fontSize:20, fontWeight:700, color:C_PDF.brand, letterSpacing:2 }}>QUOTATION</div>
            <div style={{ fontSize:9, color:'#AAA', marginTop:2 }}>Date: {today}</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:16 }}>
            <img src={LOGO_URL_PAY} alt="Deeraj Interiors" style={{ height:45, width:'auto' }} crossOrigin="anonymous" />
            <button onClick={onClose} style={{ background:'none', border:'none', fontSize:22, cursor:'pointer', color:C_PDF.gray, padding:'2px 6px', lineHeight:1 }}>✕</button>
          </div>
        </div>
        {/* Brand line */}
        <div style={{ height:3, background:C_PDF.brand }} />

        <div style={{ padding:'20px 30px 0' }}>
          {/* Page title */}
          <div style={{ textAlign:'center', fontWeight:700, fontSize:13, letterSpacing:1, marginBottom:14, color:C_PDF.dark }}>STAGE WISE PAYMENT SCHEDULE</div>

          {/* Table */}
          <div style={{ overflowX:'auto', marginBottom:20 }}>
            <table style={{ borderCollapse:'collapse', width:'100%', minWidth: TOTAL_W, fontSize:11 }}>
              <colgroup>
                <col style={{ width: STAGE_W }} />
                {PAY_COLS.map(c => <col key={c.key} style={{ width: COL_WIDTHS[c.key] }} />)}
                <col style={{ width:28 }} />
              </colgroup>
              {/* Dark header — same as PDF */}
              <thead>
                <tr style={{ background: C_PDF.dark }}>
                  <th style={{ padding:'6px 8px', textAlign:'left', color:C_PDF.white, fontWeight:700, fontSize:10, letterSpacing:0.3, borderRight:`1px solid #333` }}>Payment Stages</th>
                  {PAY_COLS.map(c => (
                    <th key={c.key} style={{ padding:'6px 6px', textAlign:'center', color:C_PDF.white, fontWeight:700, fontSize:10, letterSpacing:0.3, borderRight:`1px solid #333`, whiteSpace:'pre-line' }}>{c.label}</th>
                  ))}
                  <th style={{ background:C_PDF.dark }} />
                </tr>
              </thead>
              <tbody>
                {payStages.map((row, idx) => (
                  <tr key={idx} style={{ background: idx % 2 === 1 ? C_PDF.rowAlt : C_PDF.white }}>
                    {/* Stage name cell */}
                    <td style={{ borderBottom:`0.5px solid ${C_PDF.border}`, borderRight:`0.5px solid ${C_PDF.border}`, padding:'2px 2px' }}>
                      <input
                        value={row.stage}
                        onChange={e => update(idx, 'stage', e.target.value)}
                        style={{ ...cellBase, fontWeight:700 }}
                        placeholder="Stage name"
                      />
                    </td>
                    {PAY_COLS.map(c => (
                      <td key={c.key} style={{ borderBottom:`0.5px solid ${C_PDF.border}`, borderRight:`0.5px solid ${C_PDF.border}`, padding:'2px 2px' }}>
                        <input
                          type={c.type === 'number' ? 'text' : c.type}
                          inputMode={c.type === 'number' ? 'numeric' : undefined}
                          value={row[c.key]}
                          onChange={e => update(idx, c.key, e.target.value)}
                          style={{
                            ...cellBase,
                            color: c.type === 'number' && row[c.key] ? C_PDF.brand : C_PDF.dark,
                            fontWeight: c.type === 'number' && row[c.key] ? 700 : 400,
                            textAlign: c.type === 'number' ? 'right' : 'left',
                          }}
                          placeholder={c.type === 'date' ? 'dd/mm/yyyy' : c.type === 'number' ? '' : ''}
                        />
                      </td>
                    ))}
                    <td style={{ borderBottom:`0.5px solid ${C_PDF.border}`, textAlign:'center', padding:'2px' }}>
                      <button type="button" onClick={() => removeRow(idx)}
                        style={{ background:'none', border:'none', color:'#CCC', cursor:'pointer', fontSize:13, padding:'4px', lineHeight:1 }}
                        onMouseEnter={e => e.currentTarget.style.color='#E05A5A'}
                        onMouseLeave={e => e.currentTarget.style.color='#CCC'}>✕</button>
                    </td>
                  </tr>
                ))}
                {/* Empty add-row */}
                <tr>
                  <td colSpan={PAY_COLS.length + 2} style={{ borderTop:`0.5px solid ${C_PDF.border}`, padding:'8px 12px' }}>
                    <button type="button" onClick={addRow}
                      style={{ background:'none', border:`1.5px dashed ${C_PDF.border}`, borderRadius:4, padding:'4px 18px', fontSize:11, color:C_PDF.gray, cursor:'pointer', fontFamily:'Arial,sans-serif' }}>
                      + Add Row
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* T&C — exactly like PDF page 4 */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontWeight:700, fontSize:12, color:C_PDF.dark, marginBottom:10, letterSpacing:0.3 }}>TERMS AND CONDITIONS</div>
            <div style={{ border:`1px solid ${C_PDF.border}`, borderRadius:2, padding:'12px 14px' }}>
              {PAYMENT_TC.map(([bold, rest], i) => (
                <div key={i} style={{ display:'flex', gap:6, marginBottom:6, lineHeight:1.65 }}>
                  <span style={{ color:C_PDF.brand, fontWeight:700, fontSize:11, flexShrink:0 }}>•</span>
                  <span style={{ fontSize:10, color:C_PDF.dark }}><strong>{bold}</strong> {rest}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Signatures — same as PDF */}
          <div style={{ display:'flex', justifyContent:'space-between', padding:'18px 0 24px', borderTop:`0.5px solid ${C_PDF.border}`, marginTop:8 }}>
            <div>
              <div style={{ fontSize:10, color:C_PDF.gray, marginBottom:28 }}>Prepared By</div>
              <div style={{ width:140, height:0.5, background:C_PDF.dark, marginBottom:4 }} />
              <div style={{ fontSize:11, fontWeight:700, color:C_PDF.dark }}>{smName || 'Site Manager'}</div>
              <div style={{ fontSize:9, color:C_PDF.gray }}>Site Manager</div>
            </div>
            <div style={{ textAlign:'right' }}>
              <div style={{ fontSize:10, color:C_PDF.gray, marginBottom:28 }}>Customer Sign :</div>
              <div style={{ width:140, height:0.5, background:C_PDF.dark, marginBottom:4, marginLeft:'auto' }} />
              <div style={{ fontSize:11, fontWeight:700, color:C_PDF.dark }}>{clientName || 'Customer Name'}</div>
              <div style={{ fontSize:9, color:C_PDF.gray }}>Customer Name</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop:`1px solid ${C_PDF.border}`, padding:'14px 24px', display:'flex', justifyContent:'flex-end', gap:10, background:C_PDF.lightBg }}>
          <button type="button" onClick={onClose}
            style={{ padding:'9px 22px', border:`1.5px solid ${C_PDF.border}`, borderRadius:8, background:C_PDF.white, fontSize:13, fontWeight:600, color:C_PDF.gray, cursor:'pointer', fontFamily:'Arial,sans-serif' }}>
            Cancel
          </button>
          <button type="button" onClick={onClose}
            style={{ padding:'9px 22px', border:'none', borderRadius:8, background:C_PDF.brand, color:C_PDF.white, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'Arial,sans-serif' }}>
            ✓ Done
          </button>
        </div>
      </div>
    </div>
  );
}


export default function QuotationForm({ user }) {
  const navigate = useNavigate();
  const [showProjectMgmt, setShowProjectMgmt] = useState(false);
  const [projectType, setProjectType] = useState('');
  const [floorPlan, setFloorPlan] = useState(null);
  const [plan2D, setPlan2D] = useState(null);
  const [plan3D, setPlan3D] = useState(null);
  const floorPlanRef = useRef(null);
  const plan2DRef = useRef(null);
  const plan3DRef = useRef(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAltPhone, setClientAltPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [villaNumber, setVillaNumber] = useState('');
  const [siteName, setSiteName] = useState('');
  const [location, setLocation] = useState('');
  // Auto-fill site manager name from logged-in manager's display name
  const [smName, setSmName] = useState(() =>
    user && user.role === 'manager' ? user.display : ''
  );
  const [smPhone, setSmPhone] = useState('');
  const [smDesignation, setSmDesignation] = useState('');
  const [smBranch, setSmBranch] = useState('');
  const [projectStartDate, setProjectStartDate] = useState('');
  const [projectEndDate,   setProjectEndDate]   = useState('');
  const [tcItems, setTcItems] = useState([...DEFAULT_TC]);
  const [newTcText, setNewTcText] = useState('');
  const [noteItems, setNoteItems] = useState([...DEFAULT_NOTES]);
  const [newNoteText, setNewNoteText] = useState('');
  const [payStages, setPayStages] = useState(DEFAULT_PAY_STAGES.map(s => ({ ...s })));
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activeRoom, setActiveRoom] = useState('mbr');
  const [activeSection, setActiveSection] = useState(null); // null = rooms mode, else section key
  const [minimized, setMinimized] = useState({}); // track which room/section cards are collapsed
  const toggleMinimize = (key) => setMinimized(prev => ({ ...prev, [key]: !prev[key] }));
  const [rooms, setRooms] = useState(() => {
    if (START_EMPTY) return {}; // ADDED: start empty
    const r = {};
    Object.entries(DEFAULT_ROOMS).forEach(([k, v]) => {
      r[k] = {
        ...v,
        items: v.items.map(i => ({ ...i, width: 0, height: 0, nos: 0, unitCost: 0, remarks: '' })),
        pdfFile: null,
        pdfName: '',
      };
    });
    return r;
  });
  const [sections, setSections] = useState(() => {
    if (START_EMPTY) return {}; // ADDED: start empty
    const s = {};
    Object.entries(INITIAL_SECTIONS).forEach(([k, v]) => {
      s[k] = { ...v, items: v.items.map(i => ({ ...i, nos: 0, unitCost: 0 })) };
    });
    return s;
  });
  const [gstPercent,    setGstPercent]    = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountAmtInput, setDiscountAmtInput] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [showAddSection, setShowAddSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [dragRoomKey, setDragRoomKey] = useState(null);   // key of the room chip currently being dragged
  const [dragOverRoomKey, setDragOverRoomKey] = useState(null); // key of the chip currently hovered as drop target
  const fileInputRefs = useRef({});

  const updateItem = (roomKey, idx, field, val) => {
    setRooms(prev => ({ ...prev, [roomKey]: { ...prev[roomKey], items: prev[roomKey].items.map((it, i) => i === idx ? { ...it, [field]: val } : it) } }));
  };
  const addItem = (roomKey) => {
    setRooms(prev => ({ ...prev, [roomKey]: { ...prev[roomKey], items: [...prev[roomKey].items, { name: 'New Item', width: 0, height: 0, nos: 1, type: 'BOX', unitCost: 1300, remarks: '' }] } }));
  };
  const removeItem = (roomKey, idx) => {
    setRooms(prev => ({ ...prev, [roomKey]: { ...prev[roomKey], items: prev[roomKey].items.filter((_, i) => i !== idx) } }));
  };
  const updateRoomLabel = (roomKey, newLabel) => {
    setRooms(prev => ({ ...prev, [roomKey]: { ...prev[roomKey], label: newLabel } }));
  };

  /* Reorder rooms: move `fromKey` so it sits at `toKey`'s position.
     Rebuilds the rooms object in the new key order (JS preserves the
     insertion order of string keys, so both the nav chips and the
     stacked room cards below re-render in the new order). */
  const reorderRooms = (fromKey, toKey) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setRooms(prev => {
      const keys = Object.keys(prev);
      const from = keys.indexOf(fromKey);
      const to = keys.indexOf(toKey);
      if (from === -1 || to === -1) return prev;
      keys.splice(to, 0, keys.splice(from, 1)[0]);
      const next = {};
      keys.forEach(k => { next[k] = prev[k]; });
      return next;
    });
  };

  /* Nudge a room one slot left/right — arrow-button fallback for
     touch devices where native HTML5 drag isn't available. */
  const moveRoom = (roomKey, dir) => {
    setRooms(prev => {
      const keys = Object.keys(prev);
      const i = keys.indexOf(roomKey);
      const j = i + dir;
      if (i === -1 || j < 0 || j >= keys.length) return prev;
      [keys[i], keys[j]] = [keys[j], keys[i]];
      const next = {};
      keys.forEach(k => { next[k] = prev[k]; });
      return next;
    });
  };

  const updateSectionItem = (secKey, idx, field, val) => {
    setSections(prev => ({ ...prev, [secKey]: { ...prev[secKey], items: prev[secKey].items.map((it, i) => i === idx ? { ...it, [field]: val } : it) } }));
  };
  const addSectionItem = (secKey) => {
    setSections(prev => ({ ...prev, [secKey]: { ...prev[secKey], items: [...prev[secKey].items, newTableRow()] } }));
  };
  const removeSectionItem = (secKey, idx) => {
    setSections(prev => ({ ...prev, [secKey]: { ...prev[secKey], items: prev[secKey].items.filter((_, i) => i !== idx) } }));
  };

  const addNewSection = () => {
    const name = newSectionName.trim();
    if (!name) return;
    const key = 'custom_sec_' + Date.now();
    const color = ['#8B5CF6','#0EA5E9','#F97316','#10B981','#EC4899'][Object.keys(sections).length % 5];
    setSections(prev => ({
      ...prev,
      [key]: {
        label: name,
        badge: '📦 ' + name,
        badgeClass: 'general-badge',
        sectionNum: String(Object.keys(prev).length + 5),
        items: [{ name: 'Item', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' }],
        isCustom: true,
        color,
      }
    }));
    SECTION_COLORS[key] = color;
    SECTION_ICONS[key] = '📦';
    setNewSectionName('');
    setShowAddSection(false);
  };

  const addNewRoom = () => {
    if (!newRoomName.trim()) { toast.error('Enter a room name'); return; }
    const key = `custom_${Date.now()}`;
    const colorIdx = Object.keys(rooms).length % ROOM_COLORS.length;
    setRooms(prev => {
      const entries = Object.entries(prev);
      // Find the last custom room index; new room goes right after it
      // If no custom rooms yet, insert after cbr
      // If no cbr either, insert before accessories
      let insertAt = -1;

      // Find last custom room
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i][0].startsWith('custom_')) { insertAt = i + 1; break; }
      }

      // No custom rooms yet → insert after cbr
      if (insertAt === -1) {
        const cbrIdx = entries.findIndex(([k]) => k === 'cbr');
        insertAt = cbrIdx !== -1 ? cbrIdx + 1 : entries.length;
      }

      // Safety: never insert after accessories (keep accessories last)
      const accIdx = entries.findIndex(([k]) => k === 'accessories');
      if (accIdx !== -1 && insertAt > accIdx) insertAt = accIdx;

      const newRoom = [key, {
        label: newRoomName.trim(), color: ROOM_COLORS[colorIdx], isCustom: true,
        pdfFile: null, pdfName: '',
        items: [
          { name: 'New Item', width: 0, height: 0, nos: 0, type: 'BOX', unitCost: 0, remarks: '' },
        ]
      }];
      entries.splice(insertAt, 0, newRoom);
      return Object.fromEntries(entries);
    });
    setActiveRoom(key);
    setNewRoomName('');
    setShowAddRoom(false);
  };

  // ADDED: quick-add helpers (Rooms / Accessories / Interior Services / Other Works)
  const addQuickRoom = (c) => { setRooms(prev => prev[c.key] ? prev : insertRoom(prev, c.key, blankRoom(c.label, c.color))); setActiveRoom(c.key); toast.success(`${c.label} added`); };
  const addAccessoriesCard = () => { setRooms(prev => prev.accessories ? prev : { ...prev, accessories: blankAccessories() }); toast.success('Accessories added'); };
  // ADDED: create a new (custom) Interior Service by name
  const addCustomService = (name) => {
    if (Object.values(sections).some(s => String(s.label || '').trim().toLowerCase() === name.toLowerCase())) { toast.error(`"${name}" already exists`); return false; }
    const key = newServiceKey(); SECTION_ICONS[key] = CUSTOM_SERVICE.icon; SECTION_COLORS[key] = CUSTOM_SERVICE.color;
    setSections(prev => insertSection(prev, key, blankSection(key, name))); toast.success(`${name} added`); return true;
  };
  const addQuickSection = (c) => { setSections(prev => prev[c.key] ? prev : insertSection(prev, c.key, blankSection(c.key, c.label))); toast.success(`${c.label} added`); };

  const deleteRoom = (roomKey) => {
    const keys = Object.keys(rooms).filter(k => k !== roomKey);
    setRooms(prev => { const updated = { ...prev }; delete updated[roomKey]; return updated; });
    setActiveRoom(keys[0] || 'mbr');
  };

  const handlePdfUpload = (roomKey, file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') { toast.error('Only PDF files are allowed'); return; }
    setRooms(prev => ({ ...prev, [roomKey]: { ...prev[roomKey], pdfFile: file, pdfName: file.name } }));
    toast.success(`PDF attached to ${rooms[roomKey].label}`);
  };

  // ── Auto-save draft to localStorage ──────────────────────────
  const [autoSaveStatus, setAutoSaveStatus] = useState('');
  const autoSaveTimer = useRef(null);

  useEffect(() => {
    setAutoSaveStatus('unsaved');
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      try {
        const draft = {
          projectType, clientName, clientPhone, clientAltPhone, fullAddress,
          pincode, villaNumber, siteName, location,
          smName, smPhone, smDesignation, smBranch,
          projectStartDate, projectEndDate,
          rooms: Object.fromEntries(Object.entries(rooms).map(([k,v])=>{
            const {pdfFile,...rest}=v; return [k,rest];
          })),
          sections, gstPercent, discountAmtInput, tcItems, noteItems, payStages,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem('deeraj_draft', JSON.stringify(draft));
        setAutoSaveStatus('saved');
      } catch {
        setAutoSaveStatus('unsaved');
      }
    }, 2000);
    return () => clearTimeout(autoSaveTimer.current);
  }, [projectType, clientName, clientPhone, clientAltPhone, fullAddress,
      pincode, villaNumber, siteName, location, smName, smPhone, smDesignation, smBranch,
      projectStartDate, projectEndDate,
      rooms, sections, gstPercent, discountPercent, discountAmtInput, tcItems, noteItems, payStages]);

  // Restore draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('deeraj_draft');
      if (!saved) return;
      const d = JSON.parse(saved);
      if (d.clientName) {
        if (d.projectType)    setProjectType(d.projectType);
        if (d.clientName)     setClientName(d.clientName);
        if (d.clientPhone)    setClientPhone(d.clientPhone);
        if (d.clientAltPhone) setClientAltPhone(d.clientAltPhone);
        if (d.fullAddress)    setFullAddress(d.fullAddress);
        if (d.pincode)        setPincode(d.pincode);
        if (d.villaNumber)    setVillaNumber(d.villaNumber);
        if (d.siteName)       setSiteName(d.siteName);
        if (d.location)       setLocation(d.location);
        if (d.smName)         setSmName(d.smName);
        if (d.smPhone)        setSmPhone(d.smPhone);
        if (d.smDesignation)  setSmDesignation(d.smDesignation);
        if (d.smBranch)       setSmBranch(d.smBranch);
        if (d.gstPercent)     setGstPercent(d.gstPercent);
        if (d.discountPercent) setDiscountPercent(d.discountPercent);
        if (d.discountAmtInput) setDiscountAmtInput(d.discountAmtInput);
        if (d.tcItems?.length)setTcItems(d.tcItems);
        if (d.noteItems?.length)setNoteItems(d.noteItems);
        if (d.payStages?.length) setPayStages(d.payStages);
        if (d.rooms)  setRooms(prev => {
          // Honor the saved room ORDER first (so a reordered layout is restored),
          // then keep any default rooms that weren't in the saved draft — nothing dropped.
          const merged = {};
          Object.entries(d.rooms).forEach(([k,v]) => { merged[k] = {...v, pdfFile: null}; });
          Object.entries(prev).forEach(([k,v]) => { if (!(k in merged)) merged[k] = v; });
          return merged;
        });
        if (d.sections) setSections(prev => ({...prev, ...d.sections}));
        const ago = d.savedAt ? Math.round((Date.now()-new Date(d.savedAt))/60000) : null;
        toast.success(`Draft restored${ago!==null?' (saved '+ago+'m ago)':''}`, {duration:3000});
      }
    } catch {}
  }, []); // eslint-disable-line

  const totalInterior = Object.values(rooms).reduce((s, r) => s + calcRoomTotal(r.items), 0);
  const sectionTotals = {};
  Object.entries(sections).forEach(([k, sec]) => { sectionTotals[k] = sec.items.reduce((s, it) => s + calcTotal(it), 0); });
  const totalAllSections = Object.values(sectionTotals).reduce((s, v) => s + v, 0);
  const subtotal       = totalInterior + totalAllSections;

  // SFT calculations — per room and project total
  const roomSftMap = {};
  Object.entries(rooms).forEach(([key, room]) => {
    if (key === 'accessories') { roomSftMap[key] = 0; return; }
    roomSftMap[key] = parseFloat(room.items.reduce((s, i) => s + (i.excluded ? 0 : calcArea(i)), 0).toFixed(2));
  });
  const totalProjectSft = parseFloat(Object.values(roomSftMap).reduce((s, v) => s + v, 0).toFixed(2));
  const discountAmount = discountAmtInput > 0
    ? Math.min(Math.round(discountAmtInput), subtotal)
    : Math.round(subtotal * discountPercent / 100);
  const afterDiscount  = subtotal - discountAmount;
  const gstAmount      = Math.round(afterDiscount * gstPercent / 100);
  const grandTotal     = afterDiscount + gstAmount;
  // ── ADDED: total of all row discounts (Rate − Discounted Rate) — DISPLAY ONLY ──
  // Shown in the Discount field. Subtotal / discount / GST / Grand Total calculations above are NOT changed.
  const _rowDisc = (it) => ((parseFloat(it && it.discRate) || 0) > 0 && !(it && it.excluded)) ? (calcTotal({ ...it, discRate: 0 }) - calcTotal(it)) : 0;
  const rateDiscountTotal = Math.round((
    Object.entries(rooms).reduce((s, [k, r]) => s + (k === 'accessories' ? 0 : ((r && r.items) || []).reduce((ss, it) => ss + _rowDisc(it), 0)), 0) +
    Object.values(sections).reduce((s, sec) => s + ((sec && sec.items) || []).reduce((ss, it) => ss + _rowDisc(it), 0), 0)
  ) * 100) / 100;
  const showRateDisc  = rateDiscountTotal > 0;
  const grossSubtotal = subtotal + rateDiscountTotal; // subtotal at full Rate (before row discounts)
  // ADDED: discount % (auto) — row savings ÷ Subtotal (at Rate); display only
  const _discPct      = (v) => grossSubtotal > 0 ? +((v / grossSubtotal) * 100).toFixed(2) : 0;
  const rateDiscPct   = _discPct(rateDiscountTotal);
  const totalDiscPct  = _discPct(rateDiscountTotal + discountAmount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // ── Mandatory fields: Project Type, Full Name, Phone Number, Branch → popup lists what's missing ──
    const _missing = [];
    if (!projectType)                       _missing.push('Project Type');
    if (!String(clientName || '').trim())   _missing.push('Client Full Name');
    if (!String(clientPhone || '').trim())  _missing.push('Client Phone Number');
    if (!smBranch)                          _missing.push('Branch');
    if (_missing.length) {
      const _targets = { 'Project Type': '.project-type-grid', 'Client Full Name': 'input[placeholder="Mr. Sudharshan"]', 'Client Phone Number': 'input[placeholder="9000700930"]', 'Branch': 'select[data-required-branch]' };
      showMissingFieldsPopup(_missing, () => {
        const el = document.querySelector(_targets[_missing[0]]);
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (el.focus) setTimeout(() => el.focus(), 400); }
      });
      return;
    }
    if (!clientName || !clientPhone) { toast.error('Please fill client name and phone number'); return; }
    setLoading(true);
    try {
      // Convert PDF files to base64 for storage
      const roomsToSave = {};
      for (const [k, v] of Object.entries(rooms)) {
        const { pdfFile, ...rest } = v;
        if (pdfFile) {
          rest.pdfBase64 = await fileToBase64(pdfFile);
        }
        roomsToSave[k] = rest;
      }

      // Convert plan files to base64
      const toB64 = (file) => file ? fileToBase64(file) : Promise.resolve(null);
      const [floorPlanB64, plan2DB64, plan3DB64] = await Promise.all([toB64(floorPlan), toB64(plan2D), toB64(plan3D)]);

      const payload = {
        customer_name: clientName, customer_phone: clientPhone,
        customer_alt_phone: clientAltPhone, full_address: fullAddress,
        pincode, villa_number: villaNumber, site_name: siteName,
        location, mobile: clientPhone,
        project_type: projectType,
        floor_plan: floorPlanB64 ? { name: floorPlan.name, data: floorPlanB64 } : null,
        plan_2d: plan2DB64 ? { name: plan2D.name, data: plan2DB64 } : null,
        plan_3d: plan3DB64 ? { name: plan3D.name, data: plan3DB64 } : null,
        site_manager_name: smName, site_manager_phone: FIXED_SM_PHONE /* CHANGED: fixed numbers */,
        site_manager_designation: smDesignation, site_manager_branch: smBranch,
        project_start_date: projectStartDate || null,
        project_end_date:   projectEndDate   || null,
        rooms: roomsToSave, accessories: roomsToSave.accessories,
        pay_stages: payStages,
        ceiling_data: sections, tc_items: Array.isArray(tcItems) ? tcItems : (typeof tcItems === 'string' ? JSON.parse(tcItems) : []), note_items: Array.isArray(noteItems) ? noteItems : (typeof noteItems === 'string' ? JSON.parse(noteItems) : []), discount_percent: discountPercent, discount_amount: discountAmount, gst_percent: gstPercent, gst_amount: gstAmount,
        total_interior: totalInterior, total_ceiling: totalAllSections, grand_total: grandTotal, total_sft: totalProjectSft
      };
      const res = await api.post(`/quotations`, payload);
      toast.success(`Quotation #${res.data.quotation_id||res.data.id} saved successfully!`);
      showQuotationSavedPopup({ id: res.data.quotation_id || res.data.id, customer: clientName, site: siteName, total: grandTotal }); // success popup
      localStorage.removeItem('deeraj_draft'); // clear draft after save
      setClientName(''); setClientPhone(''); setClientAltPhone(''); setFullAddress(''); setPincode(''); setVillaNumber(''); setSiteName(''); setLocation(''); setSmName(user && user.role === 'manager' ? user.display : ''); setSmPhone(''); setSmDesignation(''); setSmBranch(''); setProjectStartDate(''); setProjectEndDate(''); setProjectType(''); setFloorPlan(null); setPlan2D(null); setPlan3D(null); setTcItems([...DEFAULT_TC]); setNoteItems([...DEFAULT_NOTES]); setPayStages(DEFAULT_PAY_STAGES.map(s => ({ ...s })));
      setRooms(() => { const r = {}; Object.entries(DEFAULT_ROOMS).forEach(([k, v]) => { r[k] = { ...v, items: v.items.map(i => ({ ...i, width:0, height:0, nos:0, unitCost:0, remarks:'' })), pdfFile: null, pdfName: '' }; }); return r; });
      setSections(() => { const s = {}; Object.entries(INITIAL_SECTIONS).forEach(([k, v]) => { s[k] = { ...v, items: v.items.map(i => ({ ...i })) }; }); return s; });
      if (START_EMPTY) { setRooms({}); setSections({}); } // ADDED: next quotation starts empty too
      setGstPercent(0); setDiscountPercent(0); setDiscountAmtInput(0);
      navigate('/quotations');
    } catch (err) {
      if (err.response?.status === 422) {
        const errs = err.response.data.errors || [];
        errs.forEach(e => toast.error(e, { duration: 4000 }));
      } else if (err.response?.status === 401) {
        toast.error('Unauthorized: check your API key');
      } else {
        const serverMsg = err.response?.data?.message;
        toast.error(serverMsg ? `Save failed: ${serverMsg}` : 'Failed to save. Is the backend running?', { duration: 6000 });
      }
    }
    setLoading(false);
  };

  const activeRoomData = rooms[activeRoom];
  const isAccessory = activeRoom === 'accessories';

  return (
    <div className="form-page fade-up">
      <div className="page-header">
        <div style={{display:'flex',alignItems:'flex-start',gap:'16px'}}>
          <button
            type="button"
            onClick={() => navigate('/quotations')}
            style={{
              display:'flex',alignItems:'center',gap:'6px',padding:'9px 16px',
              background:'transparent',border:'1.5px solid #E5E5E5',borderRadius:'9px',
              fontFamily:"'DM Sans',sans-serif",fontSize:'13px',fontWeight:'600',
              color:'#555',cursor:'pointer',transition:'all 0.2s',marginTop:'4px',flexShrink:0,
            }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor='#E8471C';e.currentTarget.style.color='#E8471C';}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor='#E5E5E5';e.currentTarget.style.color='#555';}}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M8.5 2L3.5 6.5L8.5 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
            Back
          </button>
          <div>
            <h1 className="page-title">New Quotation</h1>
            <p className="page-subtitle">Create a detailed interior work estimation</p>
          </div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:16}}>
          {autoSaveStatus && (
            <span style={{fontSize:11,fontFamily:"'DM Sans',sans-serif",fontWeight:600,
              color:autoSaveStatus==='saved'?'#10B981':autoSaveStatus==='saving'?'#F59E0B':'#94a3b8'}}>
              {autoSaveStatus==='saved'?'✓ Draft saved':autoSaveStatus==='saving'?'⏳ Saving…':'● Unsaved'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowProjectMgmt(true)}
            style={{
              display:'flex',alignItems:'center',gap:'7px',padding:'9px 16px',
              background:'linear-gradient(135deg,#1A1A1A 0%,#2d1200 100%)',
              border:'none',borderRadius:'10px',
              fontFamily:"'DM Sans',sans-serif",fontSize:'13px',fontWeight:'700',
              color:'#fff',cursor:'pointer',transition:'all 0.2s',flexShrink:0,
              boxShadow:'0 2px 10px rgba(232,71,28,0.25)',
            }}
            onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
            onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}
          >
            <span style={{fontSize:'15px'}}>📋</span> Project Management
          </button>
          <div className="grand-total-badge">
            {totalProjectSft > 0 && (
              <div style={{textAlign:'right',marginBottom:8,padding:'6px 10px',
                background:'rgba(255,255,255,0.12)',borderRadius:8,
                display:'inline-block',minWidth:'100%'}}>
                <span style={{fontSize:10,color:'rgba(255,255,255,0.7)',display:'block',marginBottom:2,
                  textTransform:'uppercase',letterSpacing:0.8}}>Total Project Area</span>
                <span style={{fontSize:20,fontWeight:900,color:'#fff',letterSpacing:0.3}}>
                  📐 {totalProjectSft.toLocaleString('en-IN')} SFT
                </span>
              </div>
            )}
            <span className="gt-label">Grand Total</span>
            <span className="gt-amount">₹{grandTotal.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Project Management Modal */}
      {showProjectMgmt && (
        <ProjectManagement onClose={() => setShowProjectMgmt(false)} />
      )}

      {/* Customer name display above form */}
      {clientName && (
        <div style={{
          marginBottom: '24px',
          padding: '16px 24px',
          background: 'linear-gradient(135deg, #1A1A1A 0%, #2d1200 100%)',
          borderRadius: '14px',
          borderLeft: '4px solid #E8471C',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: '0 4px 20px rgba(232,71,28,0.15)',
        }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '12px',
            background: '#E8471C', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '22px', fontWeight: '800',
            color: '#fff', fontFamily: "'Playfair Display', serif", flexShrink: 0,
          }}>
            {clientName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{fontSize:'11px', color:'#aaa', letterSpacing:'1.5px', textTransform:'uppercase', fontFamily:"'DM Sans',sans-serif", marginBottom:'3px'}}>Quotation For</div>
            <div style={{fontSize:'26px', fontWeight:'800', color:'#fff', fontFamily:"'Playfair Display', serif", lineHeight:'1.1', letterSpacing:'-0.3px'}}>
              {clientName}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate /* popup lists all missing fields instead of the browser bubble */>

        {/* PROJECT TYPE */}
        <section className="form-section fade-up-delay">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-badge project-badge">🏗️ Project</span>
              <span className="section-num">01</span>
              Project Type
              <span className="req" style={{ color: '#E8471C', marginLeft: 6 }}>*</span>
            </h2>
          </div>
          <div className="project-type-grid">
            {['2BHK','3BHK','4BHK','Villa','Commercial Project','Others'].map(type => (
              <label key={type} className={`project-type-card ${projectType === type ? 'selected' : ''}`}>
                <input type="radio" name="projectType" value={type} checked={projectType === type} onChange={() => setProjectType(type)} />
                <span className="project-type-icon">
                  {type === '2BHK' ? '🏠' : type === '3BHK' ? '🏠' : type === '4BHK' ? '🏡' : type === 'Villa' ? '🏰' : type === 'Commercial Project' ? '🏢' : '📋'}
                </span>
                <span className="project-type-label">{type}</span>
              </label>
            ))}
          </div>
          <div className="plan-files-grid">
            {[
              { label: 'Floor Plan', ref: floorPlanRef, file: floorPlan, set: setFloorPlan, icon: '📐' },
              { label: '2D Plan', ref: plan2DRef, file: plan2D, set: setPlan2D, icon: '📄' },
              { label: '3D Plan', ref: plan3DRef, file: plan3D, set: setPlan3D, icon: '🎨' },
            ].map(({ label, ref, file, set, icon }) => (
              <div key={label} className="plan-file-card">
                <div className="plan-file-icon">{icon}</div>
                <div className="plan-file-info">
                  <div className="plan-file-label">{label}</div>
                  {file ? (
                    <div className="plan-file-name">
                      <span title={file.name}>{file.name.length > 20 ? file.name.slice(0,20)+'…' : file.name}</span>
                      <button type="button" className="plan-file-remove" onClick={() => set(null)}>✕</button>
                    </div>
                  ) : (
                    <div className="plan-file-empty">No file attached</div>
                  )}
                </div>
                <input type="file" style={{display:'none'}} ref={ref}
                  onChange={e => { if(e.target.files[0]) set(e.target.files[0]); }} />
                <button type="button" className={`plan-file-btn ${file ? 'has-file' : ''}`}
                  onClick={() => ref.current?.click()}>
                  {file ? '↩ Replace' : '+ Attach'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* CLIENT */}
        <section className="form-section fade-up-delay">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-badge client-badge">👤 Client</span>
              <span className="section-num">02</span>
              Client Details
            </h2>
          </div>
          <div className="person-grid three-col">
            <div className="field-group">
              <label className="field-label">Full Name <span className="req">*</span></label>
              <input className="field-input" placeholder="Mr. Sudharshan" value={clientName} onChange={e => setClientName(e.target.value)} required />
            </div>
            <div className="field-group">
              <label className="field-label">Phone Number <span className="req">*</span></label>
              <input className="field-input" placeholder="9000700930" value={clientPhone} onChange={e => setClientPhone(e.target.value)} required />
            </div>
            <div className="field-group">
              <label className="field-label">Alternate Phone Number</label>
              <input className="field-input" placeholder="9100000000" value={clientAltPhone} onChange={e => setClientAltPhone(e.target.value)} />
            </div>
            <div className="field-group full-width">
              <label className="field-label">Full Address</label>
              <input className="field-input" placeholder="House No., Street, Area, City" value={fullAddress} onChange={e => setFullAddress(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Pincode</label>
              <input className="field-input" placeholder="500032" value={pincode} onChange={e => setPincode(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Villa / Flat Number</label>
              <input className="field-input" placeholder="Villa 12 / Flat 4B" value={villaNumber} onChange={e => setVillaNumber(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Site Name / Project Name</label>
              <input className="field-input" placeholder="Aparna Palm Woods" value={siteName} onChange={e => setSiteName(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Location</label>
              <input className="field-input" placeholder="Kokapet, Hyderabad" value={location} onChange={e => setLocation(e.target.value)} />
            </div>
          </div>
        </section>

        {/* SITE MANAGER */}
        <section className="form-section fade-up-delay">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-badge sm-badge">🏗️ Manager</span>
              <span className="section-num">03</span>
              Site Manager Details
            </h2>
          </div>
          <div className="person-grid three-col">
            <div className="field-group">
              <label className="field-label">Full Name</label>
              <input className="field-input" placeholder="e.g. Chandu" value={smName} onChange={e => setSmName(e.target.value)}
                readOnly={user && user.role === 'manager'}
                style={user && user.role === 'manager' ? { background: '#f5f5f5', color: '#888', cursor: 'not-allowed' } : {}}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Phone Number</label>
              {false && <input className="field-input" placeholder="9000700910" value={smPhone} onChange={e => setSmPhone(e.target.value)} />}
              <input className="field-input" value={FIXED_SM_PHONE} readOnly title="Fixed company numbers" style={{ background: '#F3F4F6', color: '#374151', cursor: 'not-allowed', fontWeight: 600 }} />{/* ADDED: fixed numbers, not editable */}
            </div>
            <div className="field-group">
              <label className="field-label">Designation</label>
              <input className="field-input" placeholder="e.g. Site Manager" value={smDesignation} onChange={e => setSmDesignation(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Branch <span className="req">*</span></label>
              <select className="field-input field-select" data-required-branch="1" value={smBranch} onChange={e => setSmBranch(e.target.value)}>
                <option value="">— Select Branch —</option>
                {['Kompally','Medchal','Gachibowli','Bheemavaram'].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">🗓 Project Start Date</label>
              <input
                className="field-input"
                type="date"
                value={projectStartDate}
                onChange={e => setProjectStartDate(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label">🏁 Project End Date</label>
              <input
                className="field-input"
                type="date"
                value={projectEndDate}
                onChange={e => setProjectEndDate(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* ROOMS — all cards stacked, each with minimize */}
        <section className="form-section fade-up-delay-2">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-badge room-badge">🏠 Rooms</span>
              <span className="section-num">04</span>
              Interior Work
            </h2>
            <div className="section-header-right">
              <div className="section-total">Total: <strong>₹{totalInterior.toLocaleString('en-IN')}</strong></div>
              {!showAddRoom ? (
                <button type="button" className="btn-add-room" onClick={() => setShowAddRoom(true)}>＋ Add Room</button>
              ) : (
                <div className="add-room-inline">
                  <input className="add-room-input" placeholder="Room name…" value={newRoomName}
                    onChange={e => setNewRoomName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addNewRoom())} autoFocus />
                  <button type="button" className="btn-confirm-room" onClick={addNewRoom}>✓</button>
                  <button type="button" className="btn-cancel-room" onClick={() => { setShowAddRoom(false); setNewRoomName(''); }}>✕</button>
                </div>
              )}
            </div>
          </div>

          {/* Quick-nav — single box */}
          <div className="nav-overview-box">
            <div className="nav-overview-group">
              <div className="nav-overview-group-title">🏠 Rooms</div>
              <div className="nav-overview-grid">
                {Object.entries(rooms).map(([key, room], idx, arr) => {
                  if (key === 'accessories') return null; // ADDED: Accessories shown in its own row below (Rooms row = wood work only)
                  const roomTotal = calcRoomTotal(room.items);
                  const isDragging = dragRoomKey === key;
                  const isDropTarget = dragOverRoomKey === key && dragRoomKey && dragRoomKey !== key;
                  return (
                    <div key={key}
                      className={`nav-overview-item${isDragging ? ' dragging' : ''}${isDropTarget ? ' drag-over' : ''}`}
                      style={{ '--chip-color': room.color }}
                      draggable
                      onDragStart={e => { setDragRoomKey(key); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', key); } catch (_) {} }}
                      onDragEnter={e => { e.preventDefault(); }}
                      onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dragOverRoomKey !== key) setDragOverRoomKey(key); }}
                      onDragLeave={() => { if (dragOverRoomKey === key) setDragOverRoomKey(null); }}
                      onDrop={e => { e.preventDefault(); const from = e.dataTransfer.getData('text/plain') || dragRoomKey; reorderRooms(from, key); setDragRoomKey(null); setDragOverRoomKey(null); }}
                      onDragEnd={() => { setDragRoomKey(null); setDragOverRoomKey(null); }}
                      title="Drag to reorder — or use the ‹ › buttons">
                      <span className="nav-ov-grip" aria-hidden="true">⠿</span>
                      <a href={"#room-card-" + key} className="nav-ov-link" draggable={false}>
                        <span className="nav-ov-icon">{ROOM_ICONS[key] || '🚪'}</span>
                        <span className="nav-ov-name">{room.label}</span>
                        <span className="nav-ov-amt">{roomTotal === 0 ? '—' : '₹' + roomTotal.toLocaleString('en-IN')}</span>
                      </a>
                      <span className="nav-ov-move">
                        <span role="button" tabIndex={0} aria-label="Move left"
                          className={`nav-ov-move-btn${idx === 0 ? ' disabled' : ''}`}
                          onClick={e => { e.preventDefault(); e.stopPropagation(); if (idx > 0) moveRoom(key, -1); }}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (idx > 0) moveRoom(key, -1); } }}>‹</span>
                        <span role="button" tabIndex={0} aria-label="Move right"
                          className={`nav-ov-move-btn${idx === arr.length - 1 ? ' disabled' : ''}`}
                          onClick={e => { e.preventDefault(); e.stopPropagation(); if (idx < arr.length - 1) moveRoom(key, 1); }}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (idx < arr.length - 1) moveRoom(key, 1); } }}>›</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <QuickAddChips empty={!Object.keys(rooms).some(k => k !== 'accessories')} emptyText="No rooms yet — click" actionLabel="Add Room" onAction={() => setShowAddRoom(true)} chips={QUICK_ROOMS.filter(c => !rooms[c.key])} onPick={addQuickRoom} />{/* ADDED: empty start + quick add */}
            </div>
            {/* ADDED: Accessories in its own row, below the wood-work rooms */}
            {rooms.accessories && (<>
            <div className="nav-overview-divider" />
            <div className="nav-overview-group">
              <div className="nav-overview-group-title">🔩 Accessories</div>
              <div className="nav-overview-grid">
                <a href="#room-card-accessories" className="nav-overview-item" style={{ '--chip-color': rooms.accessories.color }}>
                  <span className="nav-ov-icon">{ROOM_ICONS.accessories || '🔩'}</span>
                  <span className="nav-ov-name">{rooms.accessories.label}</span>
                  <span className="nav-ov-amt">{calcRoomTotal(rooms.accessories.items) === 0 ? '—' : '₹' + calcRoomTotal(rooms.accessories.items).toLocaleString('en-IN')}</span>
                </a>
              </div>
            </div>
            </>)}
            {/* ADDED: no Accessories yet → empty box with ＋ Add Accessories */}
            {!rooms.accessories && (<>
            <div className="nav-overview-divider" />
            <div className="nav-overview-group">
              <div className="nav-overview-group-title">🔩 Accessories</div>
              <QuickAddChips empty emptyText="No accessories yet — click" actionLabel="Add Accessories" onAction={addAccessoriesCard} />
            </div>
            </>)}
            {/* ADDED: Interior Services — False Ceiling / Granite / Lighting / Electrical */}
            <div className="nav-overview-divider" />
            <div className="nav-overview-group">
              <div className="nav-overview-group-title qa-title-row"><span>🛠 Interior Services</span><AddNameInline label="Add Service" placeholder="Service name (e.g. Painting)" onAdd={addCustomService} /></div>
              {Object.keys(sections).some(isServiceKey) && (
              <div className="nav-overview-grid">
                {Object.entries(sections).filter(([k]) => isServiceKey(k)).map(([key, sec]) => {
                  const secTotal = sectionTotals[key] || 0;
                  return (
                    <a key={key} href={"#room-card-sec_" + key} className="nav-overview-item" style={{ '--chip-color': SECTION_COLORS[key] }}>
                      <span className="nav-ov-icon">{SECTION_ICONS[key]}</span>
                      <span className="nav-ov-name">{sec.label}</span>
                      <span className="nav-ov-amt">{secTotal === 0 ? '—' : '₹' + secTotal.toLocaleString('en-IN')}</span>
                    </a>
                  );
                })}
              </div>
              )}
              <QuickAddChips empty={!Object.keys(sections).some(isServiceKey)} emptyText="No services yet — use ＋ Add Service or" chips={QUICK_SERVICES.filter(c => !sections[c.key])} onPick={addQuickSection} />
            </div>
            <div className="nav-overview-divider" />
            <div className="nav-overview-group">
              <div className="nav-overview-group-title-row">
                <span className="nav-overview-group-title">📐 Other Works</span>
                {!showAddSection ? (
                  <button type="button" className="btn-add-section-sm" onClick={() => setShowAddSection(true)}>＋ Add Section</button>
                ) : (
                  <div className="add-room-inline">
                    <input className="add-room-input" placeholder="Section name…" value={newSectionName}
                      onChange={e => setNewSectionName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addNewSection())} autoFocus />
                    <button type="button" className="btn-confirm-room" onClick={addNewSection}>✓</button>
                    <button type="button" className="btn-cancel-room" onClick={() => { setShowAddSection(false); setNewSectionName(''); }}>✕</button>
                  </div>
                )}
              </div>
              <div className="nav-overview-grid">
                {Object.entries(sections).map(([key, sec]) => {
                  if (isServiceKey(key)) return null; // ADDED: services shown in Interior Services row
                  const secTotal = sectionTotals[key] || 0;
                  return (
                    <a key={key} href={"#room-card-sec_" + key} className="nav-overview-item" style={{ '--chip-color': SECTION_COLORS[key] }}>
                      <span className="nav-ov-icon">{SECTION_ICONS[key]}</span>
                      <span className="nav-ov-name">{sec.label}</span>
                      <span className="nav-ov-amt">{secTotal === 0 ? '—' : '₹' + secTotal.toLocaleString('en-IN')}</span>
                    </a>
                  );
                })}
              </div>
              <QuickAddChips empty={!Object.keys(sections).some(k => !isServiceKey(k))} emptyText="No sections yet — click" actionLabel="Add Section" onAction={() => setShowAddSection(true)} chips={QUICK_OTHER.filter(c => !sections[c.key])} onPick={addQuickSection} />{/* ADDED: empty start + quick add */}
            </div>
          </div>

          <div className="all-rooms-stack">
            {Object.entries(rooms).map(([key, room]) => {
              const isMin = !!minimized[key];
              const isAcc = key === 'accessories';
              const roomTotal = isAcc
                ? room.items.reduce((s, i) => s + (i.excluded ? 0 : i.nos * i.unitCost), 0)
                : calcRoomTotal(room.items);
              return (
                <div key={key} id={"room-card-" + key} className={`room-card ${isMin ? 'minimized' : ''}`} style={{ '--room-color': room.color }}>
                  <div className="room-card-header">
                    <div className="room-card-title">
                      <span className="room-card-icon">{ROOM_ICONS[key] || '🚪'}</span>
                      {room.isCustom ? (
                        <input className="room-name-edit" value={room.label} onChange={e => updateRoomLabel(key, e.target.value)} style={{ borderColor: room.color }} />
                      ) : (
                        <span className="room-card-label">{room.label}</span>
                      )}
                      <span className="room-card-total" style={{ color: room.color }}>{roomTotal === 0 ? '—' : '₹' + roomTotal.toLocaleString('en-IN')}</span>
                      {!isAcc && roomSftMap[key] > 0 && (
                        <span style={{fontSize:11,fontWeight:700,color:'#fff',background:'#1a1a1a',
                          borderRadius:6,padding:'2px 8px',marginLeft:6,letterSpacing:0.3}}>
                          📐 {roomSftMap[key]} SFT
                        </span>
                      )}
                    </div>
                    <div className="room-card-actions">
                      {!isAcc && (
                        <div className="pdf-upload-wrap">
                          <input type="file" accept=".pdf" style={{ display: 'none' }}
                            ref={el => fileInputRefs.current[key] = el}
                            onChange={e => handlePdfUpload(key, e.target.files[0])} />
                          <button type="button" className={`btn-upload-pdf ${room.pdfName ? 'has-file' : ''}`}
                            onClick={() => fileInputRefs.current[key]?.click()}>
                            📎 {room.pdfName ? room.pdfName.slice(0, 16) + (room.pdfName.length > 16 ? '…' : '') : 'Attach PDF'}
                          </button>
                          {room.pdfName && (
                            <button type="button" className="btn-remove-pdf"
                              onClick={() => setRooms(prev => ({ ...prev, [key]: { ...prev[key], pdfFile: null, pdfName: '' } }))}>✕</button>
                          )}
                        </div>
                      )}
                      {!isAcc && <button type="button" className="btn-add-item" onClick={() => addItem(key)}>+ Add Item</button>}
                      {isAcc && <button type="button" className="btn-add-item" onClick={() => addItem('accessories')}>+ Add Item</button>}
                      <button type="button" className="btn-delete-room"
                        onClick={() => { if (window.confirm(`Delete "${room.label}"?`)) deleteRoom(key); }}>
                        🗑 Delete
                      </button>
                      <button type="button" className="btn-minimize" onClick={() => toggleMinimize(key)} title={isMin ? 'Expand' : 'Minimize'}>
                        {isMin ? '＋' : '−'}
                      </button>
                    </div>
                  </div>
                  {!isMin && (
                    isAcc ? (
                      <div className="item-table-wrap">
                        <table className="item-table">
                          <thead>
                            <tr><th>Item</th><th>Nos / Qty</th><th>Unit Cost (₹)</th><th>Total (₹)</th><th>Remarks</th><th></th></tr>
                          </thead>
                          <tbody>
                            {room.items.map((item, idx) => (
                              <tr key={idx} className="item-row" style={item.excluded ? OFF_ROW_STYLE : undefined}>
                                <td>{false && <input className="cell-input" value={item.name} onChange={e => updateItem('accessories', idx, 'name', e.target.value)} />}<NameBox value={item.name} onChange={e => updateItem('accessories', idx, 'name', e.target.value)} />{/* CHANGED: Particulars box grows in height so the full name is visible */}</td>
                                <td><input type="text" inputMode="numeric" className="cell-input num" value={item.nos} onChange={e => updateItem('accessories', idx, 'nos', parseFloat(e.target.value)||0)} /></td>
                                <td><input type="text" inputMode="numeric" className="cell-input num" value={item.unitCost} onChange={e => updateItem('accessories', idx, 'unitCost', parseFloat(e.target.value)||0)} /></td>
                                <td className="total-cell" style={item.excluded ? { textDecoration: 'line-through' } : undefined}>₹{(item.nos * item.unitCost).toLocaleString('en-IN')}</td>
                                <td><input className="cell-input" value={item.remarks} onChange={e => updateItem('accessories', idx, 'remarks', e.target.value)} /></td>
                                <td style={{ whiteSpace: 'nowrap' }}><IncludeToggle on={!item.excluded} onChange={v => updateItem('accessories', idx, 'excluded', !v)} /><button type="button" className="btn-remove" onClick={() => removeItem('accessories', idx)}>✕</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <RoomItemTableWithRemove items={room.items}
                        onUpdate={(idx, f, v) => updateItem(key, idx, f, v)}
                        onRemove={(idx) => removeItem(key, idx)} />
                    )
                  )}
                </div>
              );
            })}

            {/* SECTION CARDS — Electrical, Wooden, Marble, General */}
            {Object.entries(sections).map(([key, sec]) => {
              const isMin = !!minimized['sec_' + key];
              const secTotal = sectionTotals[key] || 0;
              return (
                <div key={key} id={"room-card-sec_" + key} className={`room-card section-card ${isMin ? 'minimized' : ''}`} style={{ '--room-color': SECTION_COLORS[key] }}>
                  <div className="room-card-header">
                    <div className="room-card-title">
                      <span className="room-card-icon">{SECTION_ICONS[key]}</span>
                      <span className="room-card-label">{sec.label}</span>
                      <span className="room-card-total" style={{ color: SECTION_COLORS[key] }}>{secTotal === 0 ? '—' : '₹' + secTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="room-card-actions">
                      <button type="button" className="btn-add-item" onClick={() => addSectionItem(key)}>+ Add Row</button>
                      <button type="button" className="btn-delete-room"
                        onClick={() => { if (window.confirm(`Delete "${sec.label}"?`)) setSections(prev => { const n={...prev}; delete n[key]; return n; }); }}>
                        🗑 Delete
                      </button>
                      <button type="button" className="btn-minimize" onClick={() => toggleMinimize('sec_' + key)} title={isMin ? 'Expand' : 'Minimize'}>
                        {isMin ? '＋' : '−'}
                      </button>
                    </div>
                  </div>
                  {!isMin && (
                    <SectionTable items={sec.items}
                      onUpdate={(idx, f, v) => updateSectionItem(key, idx, f, v)}
                      onRemove={(idx) => removeSectionItem(key, idx)} />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SUMMARY */}
        <section className="form-section summary-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-badge summary-badge">📊 Summary</span>
              <span className="section-num">09</span>
              Cost Summary
            </h2>
          </div>
          <div className="summary-grid">
            {Object.entries(rooms).map(([key, room]) => (
              <div key={key} className="summary-item" style={{ '--color': room.color }}>
                <span className="summary-room">{room.label}</span>
                <span className="summary-val">₹{calcRoomTotal(room.items).toLocaleString('en-IN')}</span>
              </div>
            ))}
            {Object.entries(sections).map(([key, sec]) => (
              <div key={key} className={`summary-item summary-${key}-item`}>
                <span className="summary-room">{sec.label}</span>
                <span className="summary-val">₹{sectionTotals[key].toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
          {/* TERMS & CONDITIONS */}
          <div className="tc-block">
            <div className="tc-header">
              <span className="tc-title">📋 Terms &amp; Conditions</span>
              <span className="tc-count">{tcItems.length} items</span>
            </div>
            <ol className="tc-list">
              {tcItems.map((item, idx) => (
                <li key={idx} className="tc-item">
                  <span className="tc-text">{item}</span>
                  <button type="button" className="tc-remove" onClick={() => setTcItems(prev => prev.filter((_,i) => i !== idx))} title="Remove">✕</button>
                </li>
              ))}
            </ol>
            <div className="tc-add-row">
              <input
                className="tc-input"
                placeholder="Add a new term or condition…"
                value={newTcText}
                onChange={e => setNewTcText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const t = newTcText.trim();
                    if (t) { setTcItems(prev => [...prev, t]); setNewTcText(''); }
                  }
                }}
              />
              <button type="button" className="tc-add-btn"
                onClick={() => { const t = newTcText.trim(); if (t) { setTcItems(prev => [...prev, t]); setNewTcText(''); } }}>
                + Add
              </button>
            </div>
          </div>

          {/* NOTE POINTS */}
          <div className="tc-block">
            <div className="tc-header">
              <span className="tc-title">📝 Note Points</span>
              <span className="tc-count">{noteItems.length} items</span>
            </div>
            <ol className="tc-list">
              {noteItems.map((item, idx) => (
                <li key={idx} className="tc-item">
                  <textarea
                    className="tc-text tc-edit"
                    rows={1}
                    value={item}
                    placeholder="Edit note point…"
                    ref={el => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }}
                    onChange={e => { setNoteItems(prev => prev.map((n,i) => i === idx ? e.target.value : n)); e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; }}
                  />
                  <button type="button" className="tc-remove" onClick={() => setNoteItems(prev => prev.filter((_,i) => i !== idx))} title="Remove">✕</button>
                </li>
              ))}
            </ol>
            <div className="tc-add-row">
              <input
                className="tc-input"
                placeholder="Add a new note point…"
                value={newNoteText}
                onChange={e => setNewNoteText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const t = newNoteText.trim();
                    if (t) { setNoteItems(prev => [...prev, t]); setNewNoteText(''); }
                  }
                }}
              />
              <button type="button" className="tc-add-btn"
                onClick={() => { const t = newNoteText.trim(); if (t) { setNoteItems(prev => [...prev, t]); setNewNoteText(''); } }}>
                + Add
              </button>
            </div>
          </div>

          <div className="totals-block">
            {!showRateDisc && (
            <div className="total-row subtotal-row">
              <span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            )}
            {/* ADDED: when row discounts exist, Subtotal is shown at full Rate (row discounts appear in Discount below) */}
            {showRateDisc && (
              <div className="total-row subtotal-row"><span>Subtotal <span className="gst-incl-note">(at Rate)</span></span><span>₹{grossSubtotal.toLocaleString('en-IN')}</span></div>
            )}
            <div className="total-row sft-total-row">
              <span>📐 Total SFT</span><span>{totalProjectSft.toLocaleString('en-IN')} SFT</span>
            </div>
            <div className="total-row gst-row">
              <span className="gst-label-wrap">
                Discount
                <div className="gst-edit-wrap">
                  <input type="text" inputMode="numeric" className="gst-input" value={discountPercent} min="0" max="100" onChange={e => { setDiscountPercent(parseFloat(e.target.value)||0); setDiscountAmtInput(0); }} placeholder="0" />
                  <span className="gst-pct-sym">%</span>
                </div>
                <div className="gst-edit-wrap">
                  <span className="gst-pct-sym">₹</span>
                  <input type="text" inputMode="numeric" className="gst-input" value={discountAmtInput > 0 ? discountAmtInput : (discountPercent > 0 ? discountAmount : '')} min="0" onChange={e => { setDiscountAmtInput(parseFloat(e.target.value)||0); setDiscountPercent(0); }} placeholder="0" />
                </div>
              </span>
              {!showRateDisc && (
              <span className="gst-amount-val" style={{color:'#10B981'}}>- ₹{discountAmount.toLocaleString('en-IN')}</span>
              )}
              {showRateDisc && <span className="gst-amount-val" style={{color:'#10B981'}}>- ₹{(rateDiscountTotal + discountAmount).toLocaleString('en-IN')}</span>}{/* ADDED: row discounts + extra discount */}
            </div>
            {/* ADDED: breakdown of the Discount amount */}
            {showRateDisc && (
              <div className="total-row" style={{ fontSize: 12, color: '#047857', paddingTop: 0 }}>
                <span>↳ Discounted Rate savings ₹{rateDiscountTotal.toLocaleString('en-IN')} ({rateDiscPct}%){discountAmount > 0 ? ` + Extra discount ₹${discountAmount.toLocaleString('en-IN')}` : ''}</span><span style={{ fontWeight: 700 }}>Total discount {totalDiscPct}%</span>
              </div>
            )}
            {showRateDisc && discountAmount === 0 && (
              <div className="total-row" style={{opacity:0.75}}>
                <span>After Discount</span><span>₹{afterDiscount.toLocaleString('en-IN')}</span>
              </div>
            )}
            {discountAmount > 0 && (
              <div className="total-row" style={{opacity:0.75}}>
                <span>After Discount</span><span>₹{afterDiscount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="total-row gst-row">
              <span className="gst-label-wrap">
                GST
                <div className="gst-edit-wrap">
                  <input type="text" inputMode="numeric" className="gst-input" value={gstPercent} min="0" max="100" onChange={e => setGstPercent(parseFloat(e.target.value)||0)} placeholder="0" />
                  <span className="gst-pct-sym">%</span>
                </div>
              </span>
              <span className="gst-amount-val">+ ₹{gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="total-row grand-total-row">
              <span>Grand Total
                {discountPercent > 0 && <span className="gst-incl-note"> ({discountPercent}% disc)</span>}
                {gstPercent > 0 && <span className="gst-incl-note"> (incl. {gstPercent}% GST)</span>}
              </span>
              <span className="gt-number">₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </section>

        <div className="form-actions">
          <button type="button" className="btn-payment" onClick={() => setShowPaymentModal(true)}>
            💳 Payment Schedule
          </button>
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <span className="btn-loading"><span className="spinner"></span> Saving...</span>
            ) : (
              <><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13 5L6.5 11.5L3 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg> Save Quotation</>
            )}
          </button>
        </div>
        {showPaymentModal && ReactDOM.createPortal(
          <PaymentModal
            payStages={payStages}
            setPayStages={setPayStages}
            onClose={() => setShowPaymentModal(false)}
            clientName={clientName}
            smName={smName}
            grandTotal={grandTotal}
          />,
          document.body
        )}
      </form>
    </div>
  );
}