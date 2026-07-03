import { useState, useEffect } from 'react';
import { useOrders, OrderItem, Order } from './OrderContext';
import { MENU_ITEMS, CATEGORIES, QUICK_DRINKS } from './menuData';
import {
  User, ShoppingCart, Trash2, Send, ArrowLeft, CheckCircle,
  Square, CheckSquare, Calculator, X, Banknote, Zap,
  PlusCircle, ChevronRight, Plus, Coffee, Clock, ChefHat, PackageCheck, Receipt
} from 'lucide-react';
import { useNavigate } from 'react-router';
import logo from '../../imports/image-1.png';
import salaBg from '../../imports/image-23.png';

// ── Profile photos (stored in localStorage) ──────────────────────────────
const PROFILES_KEY = 'ddc-profiles-v1';
function getProfiles(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(PROFILES_KEY) || '{}'); } catch { return {}; }
}
function saveProfile(username: string, photo: string) {
  const p = getProfiles(); p[username] = photo;
  localStorage.setItem(PROFILES_KEY, JSON.stringify(p));
}
function resizePhoto(file: File): Promise<string> {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 80;
      const ctx = c.getContext('2d')!;
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 0, 0, 80, 80);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.src = url;
  });
}

const S = {
  bg:      '#1A3A7A',   // Springfield blue (updated)
  bgMid:   '#1E4D8C',
  bgDark:  '#0D2D6E',
  yellow:  '#FFD90F',
  orange:  '#FF5722',   // brighter Bart-orange
  red:     '#D32F2F',   // Krusty red
  black:   '#1A0D00',
  white:   '#FFFFFF',
  cream:   '#FFF8D6',
  blue:    '#64B5F6',   // Springfield sky blue
  muted:   'rgba(255,217,15,0.45)',
  // profile photo placeholder (from image-25.png - dark navy)
  profileBg: '#1B3054',
};

const CAT_EMOJI: Record<string, string> = {
  'Desayunos': '🍳', 'Golosinas': '🌮', 'Platos Fuertes': '🍗',
  'Bebidas': '🥤', 'Chucherías': '🍬', 'Helados': '🍦',
};

const KITCHEN_CATS = new Set(['Desayunos', 'Golosinas', 'Platos Fuertes']);

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pendiente', preparing: 'Preparando', ready: '✓ Listo', delivered: 'Entregado'
};
const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  preparing: 'bg-blue-100 text-blue-800',
  ready: 'bg-green-100 text-green-800',
  delivered: 'bg-gray-100 text-gray-500',
};

// ─── User Avatar ─────────────────────────────────────────────────────────────
function UserAvatar({ username, photo, size = 32 }: { username: string; photo?: string; size?: number }) {
  const profileBg = '#1B3054';
  if (photo) {
    return (
      <img src={photo} alt={username}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: `2px solid #1A0D00`, flexShrink: 0 }}/>
    );
  }
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: profileBg, border: `2px solid #1A0D00`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.4, fontWeight: 900, color: '#FFD90F', fontFamily: "'Bangers', cursive", flexShrink: 0 }}>
      {username?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

// ─── Mini Calculator ──────────────────────────────────────────────────────────
function MiniCalc() {
  const [expr, setExpr] = useState('');
  const [disp, setDisp] = useState('0');
  const press = (v: string) => {
    if (v === 'C') { setExpr(''); setDisp('0'); return; }
    if (v === '=') {
      try {
        // eslint-disable-next-line no-new-func
        const r = Function('"use strict";return(' + expr + ')')();
        const s = String(parseFloat(Number(r).toFixed(4)));
        setDisp(s); setExpr(s);
      } catch { setDisp('Error'); setExpr(''); }
      return;
    }
    if (v === '⌫') { const n = expr.slice(0, -1) || ''; setExpr(n); setDisp(n || '0'); return; }
    const n = expr + v; setExpr(n); setDisp(n);
  };
  return (
    <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, boxShadow: `4px 4px 0 ${S.black}` }} className="w-64 p-4 select-none">
      <div style={{ background: S.black, borderRadius: 10, color: S.yellow, fontFamily: 'monospace' }} className="px-3 py-3 text-right text-2xl font-bold mb-3 truncate">{disp}</div>
      <div className="grid grid-cols-4 gap-1.5">
        {['7','8','9','÷','4','5','6','×','1','2','3','-','0','.','=','+','C','⌫'].map(b => (
          <button key={b} onClick={() => press(b === '÷' ? '/' : b === '×' ? '*' : b)}
            style={{
              background: b === '=' ? S.orange : b === 'C' ? S.red : ['÷','×','-','+'].includes(b) ? S.bgMid : S.bgDark,
              color: b === '=' || b === 'C' ? S.white : S.yellow,
              border: `2px solid ${S.black}`,
              borderRadius: 8,
              boxShadow: `2px 2px 0 ${S.black}`,
              fontFamily: "'Bangers', cursive",
            }}
            className="h-11 font-bold text-base transition-all active:scale-95">{b}</button>
        ))}
      </div>
    </div>
  );
}

// ─── Custom "Otro" item modal ─────────────────────────────────────────────────
function OtroModal({ onAdd, onClose }: {
  onAdd: (item: { name: string; price: number; category: string }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [cat, setCat] = useState('Golosinas');
  const submit = () => {
    const p = parseFloat(price);
    if (!name.trim() || !p || p <= 0) return;
    onAdd({ name: name.trim(), price: p, category: cat });
    onClose();
  };
  const inputStyle = { width: '100%', padding: '11px 14px', borderRadius: 8, border: `2px solid ${S.black}`, backgroundColor: S.cream, color: S.black, outline: 'none', fontSize: 15, boxSizing: 'border-box' as const, fontFamily: "'Nunito', sans-serif" };
  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
      <div className="w-full sm:max-w-xs overflow-hidden shadow-2xl" style={{ borderRadius: '20px 20px 0 0', background: S.yellow, border: `3px solid ${S.black}`, boxShadow: `0 -4px 0 ${S.black}` }}>
        <div className="w-10 h-1.5 rounded-full mx-auto mt-3 mb-1 sm:hidden" style={{ backgroundColor: S.black }}/>
        <div className="flex items-center justify-between p-5 pb-3">
          <h3 style={{ fontWeight: 900, fontSize: 18, color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>🍩 Producto personalizado</h3>
          <button onClick={onClose} className="p-2 rounded-xl min-w-[44px] min-h-[44px] flex items-center justify-center" style={{ backgroundColor: 'rgba(26,13,0,0.1)', border: `2px solid ${S.black}` }}>
            <X className="w-5 h-5" style={{ color: S.black }}/>
          </button>
        </div>
        <div className="space-y-4 px-5 pb-6">
          <div>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'rgba(26,13,0,0.6)', textTransform: 'uppercase', letterSpacing: 2, display: 'block', marginBottom: 6 }}>Nombre</label>
            <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Elote con chile" style={inputStyle}/>
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'rgba(26,13,0,0.6)', textTransform: 'uppercase', letterSpacing: 2, display: 'block', marginBottom: 6 }}>Precio (L.)</label>
            <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" style={{ ...inputStyle, fontWeight: 900 }}/>
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'rgba(26,13,0,0.6)', textTransform: 'uppercase', letterSpacing: 2, display: 'block', marginBottom: 6 }}>Categoría</label>
            <select value={cat} onChange={e => setCat(e.target.value)} style={{ ...inputStyle, WebkitAppearance: 'none' }}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button onClick={submit} disabled={!name.trim() || !price}
            style={{ width: '100%', padding: '13px', background: S.orange, color: S.white, fontWeight: 900, borderRadius: 9, border: `3px solid ${S.black}`, fontSize: 14, cursor: !name.trim() || !price ? 'not-allowed' : 'pointer', opacity: !name.trim() || !price ? 0.4 : 1, fontFamily: "'Bangers', cursive", letterSpacing: 1, boxShadow: `3px 3px 0 ${S.black}`, WebkitAppearance: 'none' }}>
            🍩 Agregar al pedido
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Payment Modal ─────────────────────────────────────────────────────────────
function PaymentModal({ order, extraItems, onConfirm, onCancel, onAddDrink }: {
  order: { total: number; items: OrderItem[] };
  extraItems: OrderItem[];
  onConfirm: () => void;
  onCancel: () => void;
  onAddDrink: (drink: { name: string; price: number; category: string }) => void;
}) {
  const [bill, setBill] = useState('');
  const QUICK_BILLS = [50, 100, 200, 500];
  const extrasTotal = extraItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const grandTotal = order.total + extrasTotal;
  const paid = parseFloat(bill) || 0;
  const change = paid - grandTotal;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50">
      <div style={{ background: S.white, border: `3px solid ${S.black}`, boxShadow: `0 -4px 0 ${S.black}` }} className="rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh]">
        <div className="w-10 h-1.5 rounded-full mx-auto mt-3 mb-1 sm:hidden" style={{ backgroundColor: S.black }}/>
        <div style={{ background: S.yellow, borderBottom: `3px solid ${S.black}` }} className="px-5 py-4 flex items-center justify-between shrink-0">
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", fontSize: 18, letterSpacing: 1 }}>
            <Banknote className="w-5 h-5"/>Cobrar Pedido
          </h2>
          <button onClick={onCancel} style={{ background: 'rgba(26,13,0,0.12)', border: `2px solid ${S.black}`, borderRadius: 10 }} className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center">
            <X className="w-5 h-5" style={{ color: S.black }}/>
          </button>
        </div>

        <div className="overflow-auto flex-1 p-5 space-y-4">
          <div style={{ background: S.cream, borderRadius: 12, border: `2px solid ${S.black}` }} className="p-4 space-y-1.5 max-h-36 overflow-auto">
            {order.items.map(i => (
              <div key={i.id} className="flex justify-between text-sm">
                <span style={{ color: '#555' }}>{i.quantity}× {i.name}</span>
                <span className="font-semibold" style={{ color: S.black }}>L.{(i.price * i.quantity).toFixed(2)}</span>
              </div>
            ))}
            {extraItems.map(i => (
              <div key={i.id} className="flex justify-between text-sm" style={{ color: '#2255AA' }}>
                <span>+{i.quantity}× {i.name}</span>
                <span className="font-semibold">L.{(i.price * i.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-bold mb-2 flex items-center gap-1 uppercase tracking-wide" style={{ color: S.bgMid }}>
              <Coffee className="w-3 h-3"/>Agregar al pedido
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_DRINKS.map(d => (
                <button key={d.name} onClick={() => onAddDrink(d)}
                  style={{ border: `2px solid ${S.black}`, background: S.yellow, color: S.black, borderRadius: 20, boxShadow: `2px 2px 0 ${S.black}` }}
                  className="flex items-center gap-1 px-3 py-2 text-sm font-bold transition-colors min-h-[40px] active:scale-95">
                  <Plus className="w-3.5 h-3.5"/>{d.name} L.{d.price}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 12, boxShadow: `3px 3px 0 ${S.black}` }} className="p-4 flex items-center justify-between">
            <span className="font-bold" style={{ color: S.black, fontFamily: "'Bangers', cursive", fontSize: 16 }}>Total a cobrar</span>
            <span style={{ fontSize: 28, fontWeight: 900, color: S.black, fontFamily: "'Bangers', cursive" }}>L.{grandTotal.toFixed(2)}</span>
          </div>

          <div>
            <label className="text-xs font-bold mb-2 block uppercase tracking-wide" style={{ color: S.bgMid }}>Billete recibido</label>
            <input type="number" inputMode="numeric" value={bill} onChange={e => setBill(e.target.value)}
              placeholder="0.00" autoFocus
              style={{ width: '100%', padding: '14px', borderRadius: 12, border: `3px solid ${S.black}`, background: S.cream, color: S.black, outline: 'none', fontSize: 28, fontWeight: 900, textAlign: 'center', fontFamily: 'monospace' }}/>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {QUICK_BILLS.map(v => (
              <button key={v} onClick={() => setBill(String(v))}
                style={{
                  height: 48, borderRadius: 10, fontSize: 13, fontWeight: 800,
                  background: parseFloat(bill) === v ? S.orange : S.cream,
                  color: parseFloat(bill) === v ? S.white : S.black,
                  border: `2px solid ${S.black}`,
                  boxShadow: parseFloat(bill) === v ? `2px 2px 0 ${S.black}` : `2px 2px 0 ${S.black}`,
                }}
                className="transition-all active:scale-95">
                L.{v}
              </button>
            ))}
          </div>

          <div style={{ borderRadius: 12, padding: 16, textAlign: 'center', background: change >= 0 && paid > 0 ? 'rgba(102,187,106,0.15)' : S.cream, border: `2px solid ${change >= 0 && paid > 0 ? '#66BB6A' : S.black}` }}>
            <p className="text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: S.bgMid }}>Vuelto</p>
            <p style={{ fontSize: 36, fontWeight: 900, fontFamily: 'monospace', color: change >= 0 && paid > 0 ? '#388E3C' : '#CCC' }}>
              {paid > 0 ? (change >= 0 ? `L.${change.toFixed(2)}` : '❌') : '—'}
            </p>
            {paid > 0 && change < 0 && <p style={{ color: S.red, fontSize: 12, marginTop: 4, fontWeight: 700 }}>Billete insuficiente</p>}
          </div>
        </div>

        <div style={{ borderTop: `2px solid ${S.black}` }} className="p-5 flex gap-3 shrink-0">
          <button onClick={onCancel} style={{ background: S.cream, border: `2px solid ${S.black}`, borderRadius: 14, color: S.black, fontWeight: 800, boxShadow: `2px 2px 0 ${S.black}` }} className="flex-1 h-14 text-base active:scale-95">
            Cancelar
          </button>
          <button onClick={onConfirm} disabled={change < 0 || paid === 0}
            style={{ background: change < 0 || paid === 0 ? '#CCC' : '#388E3C', color: S.white, border: `2px solid ${S.black}`, borderRadius: 14, fontWeight: 900, boxShadow: `2px 2px 0 ${S.black}`, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
            className="flex-[2] h-14 text-base disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-95">
            ✓ Entregar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Extras Modal ─────────────────────────────────────────────────────────────
function ExtrasModal({ items, activeOrders, onChargeNow, onAddToOrder, onKeepInCart, onCancel }: {
  items: OrderItem[]; activeOrders: Order[];
  onChargeNow: () => void; onAddToOrder: (id: string) => void;
  onKeepInCart: () => void; onCancel: () => void;
}) {
  const [step, setStep] = useState<'choose' | 'pick'>('choose');
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50">
      <div style={{ background: S.white, border: `3px solid ${S.black}`, boxShadow: `0 -4px 0 ${S.black}` }} className="rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm p-6 max-h-[85vh] overflow-auto">
        <div className="w-10 h-1.5 rounded-full mx-auto mb-5 sm:hidden" style={{ backgroundColor: S.black }}/>
        <div className="flex items-center justify-between mb-4">
          <h2 style={{ fontWeight: 900, fontSize: 18, color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>Extras / Directos</h2>
          <button onClick={onCancel} style={{ background: S.cream, border: `2px solid ${S.black}`, borderRadius: 10 }} className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"><X className="w-5 h-5" style={{ color: S.black }}/></button>
        </div>
        <div style={{ background: S.cream, border: `2px solid ${S.black}`, borderRadius: 12 }} className="p-4 mb-5 space-y-1.5 max-h-40 overflow-auto">
          {items.map(i => (
            <div key={i.id} className="flex justify-between text-sm">
              <span style={{ color: '#555' }}>{i.quantity}× {i.name}</span>
              <span style={{ fontWeight: 900, color: S.orange }}>L.{(i.price * i.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div style={{ borderTop: `2px solid ${S.black}` }} className="pt-2 flex justify-between font-bold">
            <span style={{ color: S.black }}>Total</span><span style={{ color: S.orange }}>L.{total.toFixed(2)}</span>
          </div>
        </div>
        {step === 'choose' ? (
          <div className="space-y-3">
            <p className="text-sm text-center mb-2" style={{ color: '#777' }}>¿Qué hacemos con estos productos?</p>
            <button onClick={onChargeNow} style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, boxShadow: `3px 3px 0 ${S.black}`, color: S.black }} className="w-full flex items-center gap-3 p-4 font-bold hover:opacity-90 min-h-[60px] active:scale-95">
              <Zap className="w-5 h-5 shrink-0"/>
              <div className="text-left flex-1">
                <p style={{ fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>Cobrar de una vez</p>
                <p className="text-xs font-normal opacity-60">Venta inmediata sin cocina</p>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0"/>
            </button>
            {activeOrders.length > 0 && (
              <button onClick={() => setStep('pick')} style={{ background: S.bg, border: `3px solid ${S.black}`, borderRadius: 14, boxShadow: `3px 3px 0 ${S.black}`, color: S.yellow }} className="w-full flex items-center gap-3 p-4 font-bold hover:opacity-90 min-h-[60px] active:scale-95">
                <PlusCircle className="w-5 h-5 shrink-0"/>
                <div className="text-left flex-1">
                  <p style={{ fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>Agregar a pedido</p>
                  <p className="text-xs opacity-50 font-normal">{activeOrders.length} pedido(s) activos</p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0"/>
              </button>
            )}
            <button onClick={onKeepInCart} style={{ background: S.cream, border: `2px solid ${S.black}`, borderRadius: 12, color: '#666' }} className="w-full py-3 font-medium text-sm hover:opacity-90 min-h-[44px] active:scale-95">
              Dejar en el carrito
            </button>
          </div>
        ) : (
          <div>
            <button onClick={() => setStep('choose')} style={{ color: S.bgMid }} className="text-sm hover:opacity-70 mb-3 min-h-[44px] flex items-center gap-1">
              <ArrowLeft className="w-4 h-4"/>Volver
            </button>
            <p className="text-sm font-semibold mb-3" style={{ color: S.black }}>Selecciona el pedido:</p>
            <div className="space-y-2 max-h-64 overflow-auto">
              {activeOrders.map(o => (
                <button key={o.id} onClick={() => onAddToOrder(o.id)}
                  style={{ border: `2px solid ${S.black}`, borderRadius: 12, background: S.cream }}
                  className="w-full flex items-center gap-3 p-3 hover:opacity-90 transition-colors text-left min-h-[64px] active:scale-95">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm" style={{ color: S.black }}>Pedido {o.id}</p>
                    <p className="text-xs truncate" style={{ color: '#777' }}>{o.items.map(i => `${i.quantity}×${i.name}`).join(', ')}</p>
                    <p className="text-xs" style={{ color: '#777' }}>{o.sentBy}</p>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full shrink-0 ${STATUS_COLOR[o.status]}`}>
                    {STATUS_LABEL[o.status]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Cart Item ─────────────────────────────────────────────────────────────────
function CartItem({ item, onRemove, onQty, isExtra }: {
  item: OrderItem; onRemove: (id: string) => void; onQty: (id: string, q: number) => void; isExtra: boolean;
}) {
  return (
    <div style={{
      borderRadius: 10, padding: '8px 10px',
      border: `2px solid ${S.black}`,
      background: isExtra ? `linear-gradient(135deg, #D0E8FF, #E8F4FF)` : S.cream,
      boxShadow: `2px 2px 0 ${S.black}`,
    }}>
      <div className="flex items-start justify-between mb-1.5">
        <h4 className="font-bold flex-1 text-xs leading-tight pr-1" style={{ color: S.black }}>{item.name}</h4>
        <button onClick={() => onRemove(item.id)} style={{ color: S.red, border: `2px solid ${S.red}`, borderRadius: 6, background: 'rgba(204,34,0,0.08)' }} className="p-1 min-w-[28px] min-h-[28px] flex items-center justify-center active:scale-95">
          <Trash2 className="w-3 h-3"/>
        </button>
      </div>
      <div className="flex items-center justify-between">
        <div style={{ display: 'flex', alignItems: 'center', background: S.white, borderRadius: 8, border: `2px solid ${S.black}`, overflow: 'hidden' }}>
          <button onClick={() => onQty(item.id, item.quantity - 1)} style={{ width: 28, height: 28, fontWeight: 900, fontSize: 13 }} className="hover:bg-yellow-100 active:bg-yellow-200 flex items-center justify-center active:scale-95">−</button>
          <span style={{ fontWeight: 900, width: 24, textAlign: 'center', fontSize: 12, color: S.black }}>{item.quantity}</span>
          <button onClick={() => onQty(item.id, item.quantity + 1)} style={{ width: 28, height: 28, fontWeight: 900, fontSize: 13 }} className="hover:bg-yellow-100 active:bg-yellow-200 flex items-center justify-center active:scale-95">+</button>
        </div>
        <p style={{ fontWeight: 900, fontSize: 12, color: S.orange }}>L.{(item.price * item.quantity).toFixed(2)}</p>
      </div>
    </div>
  );
}

// ─── Order Card ─────────────────────────────────────────────────────────────────
const STATUS_SEAL: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: '#F59E0B', text: S.black, label: '⏳ Pendiente' },
  preparing: { bg: '#2255BB', text: S.white,  label: '🍳 Preparando' },
  ready:     { bg: '#22AA55', text: S.white,  label: '✅ Listo' },
  delivered: { bg: '#888',    text: S.white,  label: '📦 Entregado' },
};

function OrderCard({ order, onDeliver, onPay, onMarkItem, isDelivered }: {
  order: Order; onDeliver: () => void; onPay: () => void;
  onMarkItem: (itemId: string) => void; isDelivered: boolean;
}) {
  const seal = STATUS_SEAL[order.status] || STATUS_SEAL.pending;
  const photo = getProfiles()[order.sentBy];

  return (
    <div style={{
      border: `3px solid ${S.black}`,
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: `4px 4px 0 ${S.black}`,
      opacity: isDelivered ? 0.6 : 1,
    }}>
      {/* Header band */}
      <div style={{ background: seal.bg, padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${S.black}` }}>
        <div>
          <p style={{ fontWeight: 900, fontSize: 18, color: seal.text, lineHeight: 1, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>{order.id}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
            <UserAvatar username={order.sentBy} photo={photo} size={24}/>
            <span style={{ fontSize: 11, color: seal.text, fontWeight: 700, opacity: 0.85 }}>{order.sentBy}</span>
            <Clock style={{ width: 10, height: 10, color: seal.text, opacity: 0.6, marginLeft: 3 }}/>
            <span style={{ fontSize: 11, color: seal.text, opacity: 0.75 }}>
              {new Date(order.timestamp).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
        <div style={{ padding: '3px 9px', borderRadius: 20, background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.3)' }}>
          <span style={{ fontSize: 10, fontWeight: 800, color: S.white }}>{seal.label}</span>
        </div>
      </div>

      {/* Body */}
      <div style={{ backgroundColor: S.white }}>
        <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {order.items.map(item => {
            const done = order.deliveredItems.includes(item.id);
            return (
              <button key={item.id} onClick={() => !isDelivered && onMarkItem(item.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px',
                  borderRadius: 8, textAlign: 'left', minHeight: 36,
                  border: `2px solid ${done ? '#22AA55' : '#DDD'}`,
                  WebkitAppearance: 'none',
                  cursor: isDelivered ? 'default' : 'pointer',
                  backgroundColor: done ? 'rgba(34,170,85,0.08)' : S.cream,
                  transition: 'all 0.15s',
                }}>
                {done
                  ? <CheckSquare style={{ width: 15, height: 15, color: '#22AA55', flexShrink: 0 }}/>
                  : <Square style={{ width: 15, height: 15, color: '#CCC', flexShrink: 0 }}/>}
                <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: done ? '#AAA' : S.black, textDecoration: done ? 'line-through' : 'none', lineHeight: 1.3 }}>
                  {item.quantity}× {item.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 900, color: S.orange }}>L.{(item.price * item.quantity).toFixed(2)}</span>
              </button>
            );
          })}
        </div>

        <div style={{ padding: '8px 12px 10px', borderTop: `1px solid #EEE` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#666' }}>Total:</span>
            <span style={{ fontWeight: 900, color: S.orange, fontSize: 17, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>L.{order.total.toFixed(2)}</span>
          </div>
          {!isDelivered && (
            <div className="flex gap-2">
              <button onClick={onDeliver}
                style={{ padding: '8px 4px', background: S.cream, border: `2px solid ${S.black}`, borderRadius: 8, color: S.black, fontWeight: 800, fontSize: 12, cursor: 'pointer', minHeight: 40, WebkitAppearance: 'none', boxShadow: `2px 2px 0 ${S.black}` }}
                className="flex-1 flex items-center justify-center gap-1 active:scale-95">
                <PackageCheck style={{ width: 13, height: 13 }}/>Entregar
              </button>
              <button onClick={onPay}
                style={{ padding: '8px 4px', background: S.yellow, border: `2px solid ${S.black}`, borderRadius: 8, color: S.black, fontWeight: 900, fontSize: 12, cursor: 'pointer', minHeight: 40, WebkitAppearance: 'none', boxShadow: `2px 2px 0 ${S.black}`, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
                className="flex-[2] flex items-center justify-center gap-1 active:scale-95">
                <Banknote style={{ width: 13, height: 13 }}/>💰 Cobrar
              </button>
            </div>
          )}
          {isDelivered && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px 0', color: '#888', fontSize: 12 }}>
              <CheckCircle style={{ width: 13, height: 13, color: '#22AA55' }}/>
              <span style={{ fontWeight: 700 }}>¡Excelente, Springfield!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── DrinkPanel ───────────────────────────────────────────────────────────────
// Secciones del panel: primero gaseosas, luego agua/té/jugos, luego helados, chucherías
const DRINK_SECTIONS: { label: string; icon: string; names: string[] }[] = [
  {
    label: 'Gaseosas', icon: '🥤',
    names: [
      'Gaseosa Portátil','Gaseosa Lata','Mountain D Peq.','California',
      'Refresco 1.1 Litros','Refresco 1.5 Litros','Refresco 2 Litros','Refresco 3 Litros',
    ],
  },
  {
    label: 'Agua / Jugos / Té', icon: '🧃',
    names: [
      'Agua','Agua Dasani 1/2 Lt','Agua Dasani 1 Lt',
      'Jugos Naturales 500ml','Jugo de Lata','Jugo de Cartón','Jugo de la Granja',
      'Té Lipton','Gatorade',
    ],
  },
  { label: 'Helados', icon: '🍦', names: [] },   // relleno con categoría
  { label: 'Chucherías', icon: '🍬', names: [] }, // relleno con categoría
];

function DrinkPanel({ onAdd }: { onAdd: (item: { name: string; price: number; category: string }) => void }) {
  const byName = Object.fromEntries(MENU_ITEMS.map(i => [i.name, i]));

  return (
    <div style={{ width:210, flexShrink:0, background:'#071A42', borderLeft:`3px solid #1A0D00`, display:'flex', flexDirection:'column', position:'relative', zIndex:1 }}>
      {/* Header */}
      <div style={{ padding:'10px 12px 8px', background:'#04112E', borderBottom:`3px solid #1A0D00` }}>
        <p style={{ fontFamily:"'Bangers',cursive", letterSpacing:3, fontSize:18, color:'#FFD90F', lineHeight:1 }}>🥤 FRESCOS</p>
        <p style={{ fontSize:10, color:'rgba(255,217,15,0.4)', letterSpacing:1, marginTop:3, fontWeight:700, textTransform:'uppercase' }}>cobro directo ⚡</p>
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth:'none' }}>
        {DRINK_SECTIONS.map(section => {
          let items: typeof MENU_ITEMS;
          if (section.names.length > 0) {
            items = section.names.map(n => byName[n]).filter(Boolean);
          } else {
            // Helados / Chucherías: por categoría
            items = MENU_ITEMS.filter(i => i.category === section.label);
          }
          if (!items.length) return null;
          return (
            <div key={section.label}>
              {/* Section header */}
              <div style={{ padding:'7px 12px 5px', background:'rgba(255,217,15,0.08)', borderBottom:`1px solid rgba(255,217,15,0.12)`, display:'flex', alignItems:'center', gap:6, position:'sticky', top:0 }}>
                <span style={{ fontSize:14 }}>{section.icon}</span>
                <span style={{ fontSize:11, fontWeight:900, color:'#FFD90F', textTransform:'uppercase', letterSpacing:1, fontFamily:"'Bangers',cursive" }}>{section.label}</span>
              </div>
              {/* Items */}
              {items.map((item, i) => (
                <button key={i} onClick={() => onAdd(item)}
                  style={{
                    width:'100%', padding:'10px 12px',
                    background: i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent',
                    border:'none', borderBottom:`1px solid rgba(255,217,15,0.07)`,
                    textAlign:'left', cursor:'pointer',
                    display:'flex', alignItems:'center', justifyContent:'space-between', gap:8,
                    WebkitAppearance:'none', minHeight:50,
                  }}
                  className="active:bg-yellow-400/10 transition-colors">
                  <span style={{ fontSize:13, fontWeight:700, color:'rgba(255,255,255,0.92)', lineHeight:1.25, flex:1 }}>{item.name}</span>
                  <span style={{ fontSize:15, fontWeight:900, color:'#FFD90F', fontFamily:"'Bangers',cursive", letterSpacing:1, flexShrink:0, background:'rgba(255,217,15,0.12)', padding:'1px 7px', borderRadius:12 }}>
                    {item.price}
                  </span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Quick drinks para agregar a pedidos existentes ─────────────────────────
const QUICK_DRINK_BTNS = [
  { name:'Agua', price:10 }, { name:'Gaseosa Portátil', price:30 },
  { name:'Gaseosa Lata', price:27 }, { name:'Jugo de Lata', price:20 },
  { name:'Jugo de Cartón', price:25 }, { name:'Té Lipton', price:35 },
  { name:'California', price:32 }, { name:'Agua Dasani 1/2 Lt', price:20 },
];

function OrdersView({ activeOrders, deliveredOrders, updateOrderStatus, handleOrderPayment, markItemReady, addItemsToOrder, addTransaction }: {
  activeOrders: Order[]; deliveredOrders: Order[];
  updateOrderStatus: (id:string, s:Order['status'])=>void;
  handleOrderPayment: (o:Order)=>void;
  markItemReady: (orderId:string, itemId:string)=>void;
  addItemsToOrder: (id:string, items:OrderItem[])=>void;
  addTransaction: (tx:any)=>void;
}) {
  const [drinkTarget, setDrinkTarget] = useState<{name:string;price:number}|null>(null);

  const handleDrinkTap = (drink: {name:string;price:number}) => {
    if (activeOrders.length === 0) {
      // Sin pedidos activos: cobro directo
      addTransaction({ amount: drink.price, type:'sale', description:`Venta directa: 1x ${drink.name}` });
    } else if (activeOrders.length === 1) {
      // Solo un pedido: agregar directamente
      addItemsToOrder(activeOrders[0].id, [{ id:crypto.randomUUID(), name:drink.name, price:drink.price, quantity:1, category:'Bebidas' }]);
    } else {
      setDrinkTarget(drink);
    }
  };

  const addToOrder = (orderId: string) => {
    if (!drinkTarget) return;
    addItemsToOrder(orderId, [{ id:crypto.randomUUID(), name:drinkTarget.name, price:drinkTarget.price, quantity:1, category:'Bebidas' }]);
    setDrinkTarget(null);
  };

  return (
    <div className="flex-1 overflow-auto" style={{ backgroundColor: S.bg }}>
      {/* ── Bebidas rápidas ── */}
      <div style={{ padding:'10px 12px 8px', background: S.bgDark, borderBottom:`2px solid rgba(255,217,15,0.15)`, position:'sticky', top:0, zIndex:5 }}>
        <p style={{ fontSize:10, fontWeight:800, color:S.muted, textTransform:'uppercase', letterSpacing:2, marginBottom:7 }}>🥤 Agregar bebida a pedido</p>
        <div style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:4, scrollbarWidth:'none' }}>
          {QUICK_DRINK_BTNS.map(d => (
            <button key={d.name} onClick={() => handleDrinkTap(d)}
              style={{ flexShrink:0, padding:'6px 10px', background:S.yellow, border:`2px solid ${S.black}`, borderRadius:20, fontSize:11, fontWeight:900, color:S.black, cursor:'pointer', boxShadow:`2px 2px 0 ${S.black}`, whiteSpace:'nowrap', WebkitAppearance:'none' }}
              className="active:scale-95">
              {d.name} <span style={{ color:S.orange }}>L.{d.price}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Picker de pedido (cuando hay varios) ── */}
      {drinkTarget && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center p-4">
          <div style={{ background:S.yellow, border:`3px solid ${S.black}`, borderRadius:16, padding:20, width:'100%', maxWidth:360, boxShadow:`6px 6px 0 ${S.black}` }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <p style={{ fontWeight:900, color:S.black, fontFamily:"'Bangers', cursive", letterSpacing:1, fontSize:17 }}>
                ¿A qué pedido agregar {drinkTarget.name}?
              </p>
              <button onClick={()=>setDrinkTarget(null)} style={{ background:'rgba(26,13,0,0.12)', border:`2px solid ${S.black}`, borderRadius:8, padding:6 }}>
                <X className="w-4 h-4" style={{ color:S.black }}/>
              </button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {activeOrders.map(o => (
                <button key={o.id} onClick={()=>addToOrder(o.id)}
                  style={{ padding:'12px 14px', background:S.white, border:`2px solid ${S.black}`, borderRadius:10, textAlign:'left', cursor:'pointer', boxShadow:`2px 2px 0 ${S.black}`, WebkitAppearance:'none' }}
                  className="active:scale-95">
                  <div style={{ fontWeight:900, color:S.black, fontSize:14, fontFamily:"'Bangers', cursive", letterSpacing:1 }}>{o.id}</div>
                  <div style={{ fontSize:11, color:'#666', marginTop:2 }}>{o.sentBy} · {o.items.map(i=>`${i.quantity}×${i.name}`).join(', ').slice(0,60)}</div>
                </button>
              ))}
              <button onClick={()=>{ addTransaction({amount:drinkTarget.price,type:'sale',description:`Venta directa: 1x ${drinkTarget.name}`}); setDrinkTarget(null); }}
                style={{ padding:'12px 14px', background:S.orange, border:`2px solid ${S.black}`, borderRadius:10, cursor:'pointer', fontWeight:900, color:S.white, fontFamily:"'Bangers', cursive", letterSpacing:1, boxShadow:`2px 2px 0 ${S.black}`, WebkitAppearance:'none' }}
                className="active:scale-95">
                ⚡ Cobrar directo L.{drinkTarget.price}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding:'12px 12px 80px' }}>
        {/* Activos */}
        <div style={{ marginBottom:16 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:10 }}>
            <span style={{ width:10,height:10,borderRadius:'50%',background:S.yellow,display:'inline-block' }} className="animate-pulse"/>
            <span style={{ fontWeight:900,color:S.yellow,fontFamily:"'Bangers', cursive",letterSpacing:1,fontSize:16 }}>Activos</span>
            {activeOrders.length>0 && (
              <span style={{ background:S.yellow,color:S.black,fontSize:11,fontWeight:900,padding:'2px 8px',borderRadius:20,border:`2px solid ${S.black}` }}>{activeOrders.length}</span>
            )}
          </div>
          {activeOrders.length === 0 ? (
            <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px 16px',background:'rgba(255,217,15,0.05)',borderRadius:14,border:`2px solid rgba(255,217,15,0.12)` }}>
              <CheckCircle className="w-10 h-10 mb-2" style={{ color:'rgba(255,217,15,0.2)' }}/>
              <p style={{ color:'rgba(255,217,15,0.35)',fontWeight:700,fontSize:13 }}>Sin pedidos activos</p>
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:12 }}>
              {activeOrders.map(order => (
                <OrderCard key={order.id} order={order} isDelivered={false}
                  onDeliver={() => updateOrderStatus(order.id,'delivered')}
                  onPay={() => handleOrderPayment(order)}
                  onMarkItem={itemId => markItemReady(order.id, itemId)}/>
              ))}
            </div>
          )}
        </div>

        {/* Entregados */}
        {deliveredOrders.length > 0 && (
          <div>
            <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:10 }}>
              <span style={{ width:8,height:8,borderRadius:'50%',background:'rgba(255,217,15,0.25)',display:'inline-block' }}/>
              <span style={{ fontWeight:700,color:'rgba(255,217,15,0.35)',fontSize:13 }}>Entregados hoy</span>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:10 }}>
              {deliveredOrders.slice().reverse().map(order => (
                <OrderCard key={order.id} order={order} isDelivered={true} onDeliver={()=>{}} onPay={()=>{}} onMarkItem={()=>{}}/>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
const VALID_USERS = [
  { username: 'Quedadito1', password: 'eliaselmejor' },
  { username: 'Quedadito2', password: 'eliaselmejor' },
  { username: 'WASHO', password: 'goku000' },
  { username: 'WATA', password: 'goku000' },
  { username: 'elias', password: 'elias123' },
  { username: 'tias', password: 'tranquila' },
];

export default function POSTerminal() {
  const navigate = useNavigate();
  const { addOrder, addItemsToOrder, addTransaction, orders, updateOrderStatus, markItemReady } = useOrders();
  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0]);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loggedInUser, setLoggedInUser] = useState('');
  const [view, setView] = useState<'menu' | 'orders'>('menu');
  const [showCalc, setShowCalc] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [showOtro, setShowOtro] = useState(false);
  const [extrasItems, setExtrasItems] = useState<OrderItem[]>([]);
  const [showExtras, setShowExtras] = useState(false);
  const [quickChargeItems, setQuickChargeItems] = useState<OrderItem[]>([]);
  const [showQuickPay, setShowQuickPay] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [paymentExtras, setPaymentExtras] = useState<OrderItem[]>([]);
  const [autoChargeNotif, setAutoChargeNotif] = useState<{ name: string; price: number } | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [myPhoto, setMyPhoto] = useState<string>('');
  const [profiles, setProfiles] = useState<Record<string,string>>({});

  useEffect(() => {
    const p = getProfiles();
    setProfiles(p);
    if (loggedInUser) setMyPhoto(p[loggedInUser] || '');
  }, [loggedInUser]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !loggedInUser) return;
    const b64 = await resizePhoto(file);
    saveProfile(loggedInUser, b64);
    setMyPhoto(b64);
    setProfiles(prev => ({ ...prev, [loggedInUser]: b64 }));
  };

  useEffect(() => {
    if (!showCalc) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-calc]')) setShowCalc(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showCalc]);

  const handleLogin = () => {
    const u = VALID_USERS.find(u => u.username === username && u.password === password);
    if (u) { setIsLoggedIn(true); setLoggedInUser(u.username); }
    else { alert('Usuario o contraseña incorrectos'); setPassword(''); }
  };

  const addToCart = (item: { name: string; price: number; category: string }) => {
    const AUTO_CHARGE_CATS = new Set(['Bebidas', 'Chucherías', 'Helados']);
    if (AUTO_CHARGE_CATS.has(item.category)) {
      addTransaction({ amount: item.price, type: 'sale', description: `Venta directa: 1x ${item.name}` });
      setAutoChargeNotif({ name: item.name, price: item.price });
      setTimeout(() => setAutoChargeNotif(null), 1500);
      return;
    }
    setCart(prev => {
      const ex = prev.find(c => c.name === item.name);
      if (ex) return prev.map(c => c.name === item.name ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { id: crypto.randomUUID(), name: item.name, price: item.price, quantity: 1, category: item.category }];
    });
  };
  const removeFromCart = (id: string) => setCart(p => p.filter(i => i.id !== id));
  const updateQty = (id: string, q: number) => { if (q <= 0) removeFromCart(id); else setCart(p => p.map(i => i.id === id ? { ...i, quantity: q } : i)); };
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const kitchenInCart = cart.filter(i => KITCHEN_CATS.has(i.category));
  const extrasInCart = cart.filter(i => !KITCHEN_CATS.has(i.category));

  const sendToKitchen = () => {
    if (cart.length === 0) return;
    const orderId = invoiceNumber.trim() ? `#${invoiceNumber.trim()}` : `#${Date.now().toString().slice(-6)}`;
    if (kitchenInCart.length > 0) {
      addOrder({ id: orderId, items: kitchenInCart, total: kitchenInCart.reduce((s, i) => s + i.price * i.quantity, 0), timestamp: new Date().toISOString(), status: 'pending', sentBy: loggedInUser });
    }
    setInvoiceNumber('');
    if (extrasInCart.length > 0) {
      setExtrasItems(extrasInCart); setCart(extrasInCart); setShowExtras(true);
    } else {
      setCart([]); setCartOpen(false);
    }
  };

  const addDrinkToPayment = (drink: { name: string; price: number; category: string }) => {
    setPaymentExtras(prev => {
      const ex = prev.find(i => i.name === drink.name);
      if (ex) return prev.map(i => i.name === drink.name ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { id: crypto.randomUUID(), name: drink.name, price: drink.price, quantity: 1, category: drink.category }];
    });
  };

  const confirmOrderPayment = () => {
    if (!payingOrderId) return;
    if (paymentExtras.length > 0) addItemsToOrder(payingOrderId, paymentExtras);
    updateOrderStatus(payingOrderId, 'delivered');
    setPayingOrderId(null); setPaymentExtras([]);
  };

  const AUTO_CHARGE_CATS = new Set(['Bebidas', 'Chucherías', 'Helados']);
  const handleOrderPayment = (order: Order) => {
    const allAutoCharge = order.items.every(item => AUTO_CHARGE_CATS.has(item.category));
    if (allAutoCharge) { updateOrderStatus(order.id, 'delivered'); }
    else { setPayingOrderId(order.id); setPaymentExtras([]); }
  };

  const confirmQuickCharge = () => {
    const t = quickChargeItems.reduce((s, i) => s + i.price * i.quantity, 0);
    addTransaction({ amount: t, type: 'sale', description: `Venta directa: ${quickChargeItems.map(i => `${i.quantity}×${i.name}`).join(', ')}` });
    setQuickChargeItems([]); setShowQuickPay(false); setCart([]); setExtrasItems([]); setCartOpen(false);
  };

  const activeOrders = orders.filter(o => o.status !== 'delivered');
  const deliveredOrders: typeof orders = [];
  const payingOrder = payingOrderId ? orders.find(o => o.id === payingOrderId) : null;
  const filteredItems = MENU_ITEMS.filter(i => i.category === selectedCat);

  const inputStyle = { width: '100%', padding: '14px 16px', borderRadius: 10, border: `2px solid ${S.black}`, backgroundColor: S.cream, color: S.black, outline: 'none', fontSize: 15, boxSizing: 'border-box' as const, fontFamily: "'Nunito', sans-serif" };

  // ── Login ──────────────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div className="h-screen flex" style={{ backgroundColor: S.bg }}>
        {/* Left panel — sala de los Simpson */}
        <div className="hidden md:flex md:w-2/5 flex-col items-center justify-center p-10 relative overflow-hidden" style={{ borderRight: `3px solid ${S.yellow}` }}>
          <img src={salaBg} alt="Springfield" style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover' }}/>
          <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.45)' }}/>
          <div style={{ position:'relative', zIndex:1, textAlign:'center' }}>
            <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 20, padding: 24, boxShadow: `6px 6px 0 ${S.black}`, display:'inline-block', marginBottom:20 }}>
              <img src={logo} alt="Don de Chuy" style={{ width: 100, height: 'auto' }}/>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: S.yellow, marginBottom: 10, fontFamily: "'Bangers', cursive", letterSpacing: 2, textShadow: `3px 3px 0 ${S.black}` }}>Don de Chuy</h1>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: S.yellow, border: `2px solid ${S.black}`, padding: '5px 16px', borderRadius: 6, boxShadow: `2px 2px 0 ${S.black}` }}>
              <span style={{ color: S.black, fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', fontWeight: 900, fontFamily: "'Bangers', cursive" }}>🌟 Terminal POS · Springfield</span>
            </div>
          </div>
        </div>

        {/* Right — login */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 relative" style={{ backgroundColor: S.bg }}>
          {/* Mobile: sala de fondo */}
          <img src={salaBg} alt="" className="md:hidden" style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.18 }}/>
          <div style={{ position:'relative', zIndex:1, width:'100%' }}>
          <button onClick={() => navigate('/')} className="self-start mb-8 flex items-center gap-2 min-h-[44px]" style={{ color: S.muted, fontSize: 13 }}>
            <ArrowLeft className="w-4 h-4"/>Regresar
          </button>
          <div className="w-full max-w-sm">
            <div className="text-center mb-6 md:hidden">
              <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, padding: 14, display: 'inline-block', marginBottom: 12, boxShadow: `4px 4px 0 ${S.black}` }}>
                <img src={logo} alt="Don de Chuy" style={{ width: 70, height: 'auto' }}/>
              </div>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 900, color: S.yellow, marginBottom: 4, fontFamily: "'Bangers', cursive", letterSpacing: 2, textShadow: `2px 2px 0 ${S.black}` }}>¡Hola, Springfield!</h2>
            <p style={{ color: S.muted, fontSize: 13, marginBottom: 24 }}>Ingresa tus credenciales para continuar</p>
            <div className="space-y-4">
              <div>
                <label style={{ fontSize: 10, fontWeight: 800, color: S.yellow, textTransform: 'uppercase', letterSpacing: 2, display: 'block', marginBottom: 6 }}>Usuario</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Tu nombre" style={inputStyle}/>
              </div>
              <div>
                <label style={{ fontSize: 10, fontWeight: 800, color: S.yellow, textTransform: 'uppercase', letterSpacing: 2, display: 'block', marginBottom: 6 }}>Contraseña</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleLogin()} placeholder="Código secreto"
                  style={inputStyle}/>
              </div>
              <button onClick={handleLogin} style={{ width: '100%', padding: '14px', background: S.yellow, color: S.black, fontWeight: 900, borderRadius: 10, border: `3px solid ${S.black}`, fontSize: 16, cursor: 'pointer', boxShadow: `4px 4px 0 ${S.black}`, WebkitAppearance: 'none', marginTop: 4, fontFamily: "'Bangers', cursive", letterSpacing: 2 }}>
                🍩 ¡Entrar!
              </button>
            </div>
          </div>
          </div>{/* /zIndex wrapper */}
        </div>
      </div>
    );
  }

  // ── Cart panel ──────────────────────────────────────────────────────────────
  const CartPanel = (
    <div className="flex flex-col h-full" style={{ backgroundColor: S.bgDark }}>
      <div style={{ background: S.yellow, borderBottom: `3px solid ${S.black}` }} className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5" style={{ color: S.black }}/>
          <span className="font-bold text-base" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 16 }}>Pedido</span>
          {cart.length > 0 && (
            <span style={{ background: S.orange, color: S.white, border: `2px solid ${S.black}`, borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900 }}>
              {cart.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(26,13,0,0.15)', borderRadius: 10, padding: '5px 10px', border: `1px solid rgba(26,13,0,0.3)` }}>
            <div style={{ width: 22, height: 22, borderRadius: '50%', background: S.orange, color: S.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, border: `2px solid ${S.black}` }}>
              {loggedInUser[0]}
            </div>
            <span style={{ fontSize: 11, fontWeight: 800, color: S.black }}>{loggedInUser}</span>
          </div>
          <button onClick={() => setCartOpen(false)} className="p-2 rounded-xl lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center">
            <X className="w-5 h-5" style={{ color: S.black }}/>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-2">
        {cart.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingCart className="w-10 h-10 mx-auto mb-2" style={{ color: 'rgba(255,217,15,0.2)' }}/>
            <p className="text-sm" style={{ color: 'rgba(255,217,15,0.35)' }}>Sin pedidos aún</p>
          </div>
        ) : (
          <>
            {kitchenInCart.length > 0 && (
              <p className="text-xs font-bold px-1 flex items-center gap-1.5 uppercase tracking-wide" style={{ color: S.muted }}>
                <ChefHat className="w-3 h-3"/>Cocina
              </p>
            )}
            {kitchenInCart.map(i => <CartItem key={i.id} item={i} onRemove={removeFromCart} onQty={updateQty} isExtra={false}/>)}
            {extrasInCart.length > 0 && (
              <p className="text-xs font-bold px-1 flex items-center gap-1.5 mt-3 uppercase tracking-wide" style={{ color: S.muted }}>
                <Zap className="w-3 h-3"/>Directo
              </p>
            )}
            {extrasInCart.map(i => <CartItem key={i.id} item={i} onRemove={removeFromCart} onQty={updateQty} isExtra={true}/>)}
          </>
        )}
      </div>

      <div className="p-3 space-y-2.5" style={{ borderTop: `2px solid rgba(255,217,15,0.2)`, backgroundColor: S.bgDark }}>
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 shrink-0" style={{ color: S.muted }}/>
          <input type="text" placeholder="# Factura (opcional)" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)}
            style={{ flex: 1, fontSize: 13, border: `2px solid rgba(255,217,15,0.3)`, borderRadius: 7, padding: '6px 10px', outline: 'none', backgroundColor: 'rgba(255,217,15,0.08)', color: S.yellow, fontFamily: "'Nunito', sans-serif" }}/>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,217,15,0.08)', border: `1px solid rgba(255,217,15,0.2)` }}>
          <span className="text-sm font-bold" style={{ color: S.muted }}>Total</span>
          <span style={{ fontSize: 22, fontWeight: 900, color: S.yellow, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>L.{cartTotal.toFixed(2)}</span>
        </div>
        {extrasInCart.length > 0 && kitchenInCart.length === 0 ? (
          <button onClick={() => { setQuickChargeItems(extrasInCart); setShowQuickPay(true); }}
            style={{ width: '100%', padding: '13px', background: '#166534', color: S.white, fontWeight: 900, borderRadius: 10, border: `3px solid ${S.black}`, fontSize: 14, cursor: 'pointer', minHeight: 52, boxShadow: `3px 3px 0 ${S.black}`, WebkitAppearance: 'none', fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
            className="flex items-center justify-center gap-2 active:scale-95">
            <Zap className="w-5 h-5"/>⚡ Cobrar Directo
          </button>
        ) : (
          <button onClick={sendToKitchen} disabled={cart.length === 0}
            style={{ width: '100%', padding: '13px', background: cart.length === 0 ? 'rgba(255,217,15,0.15)' : S.yellow, color: cart.length === 0 ? 'rgba(255,217,15,0.3)' : S.black, fontWeight: 900, borderRadius: 10, border: `3px solid ${cart.length === 0 ? 'rgba(255,217,15,0.2)' : S.black}`, fontSize: 14, cursor: cart.length === 0 ? 'not-allowed' : 'pointer', minHeight: 52, boxShadow: cart.length > 0 ? `3px 3px 0 ${S.black}` : 'none', WebkitAppearance: 'none', fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
            className="flex items-center justify-center gap-2 active:scale-95">
            <Send className="w-5 h-5"/>
            {kitchenInCart.length > 0 && extrasInCart.length > 0 ? '🍩 Enviar + Extras' : '🍳 Enviar a Cocina'}
          </button>
        )}
      </div>
    </div>
  );

  // ── Main layout ──────────────────────────────────────────────────────────────
  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: S.bg }}>
      {/* Header */}
      <header className="flex items-center justify-between px-2 sm:px-4 py-2 sm:py-3 shrink-0 relative overflow-hidden" style={{ background: S.yellow, borderBottom: `3px solid ${S.black}`, boxShadow: `0 4px 0 ${S.black}` }}>
        <div className="flex items-center gap-1.5 sm:gap-3 relative z-10">
          <button onClick={() => navigate('/')} style={{ padding: '8px 10px', borderRadius: 8, backgroundColor: 'rgba(26,13,0,0.12)', border: `2px solid ${S.black}`, color: S.black, minWidth: 40, minHeight: 40, boxShadow: `2px 2px 0 ${S.black}` }} className="flex items-center justify-center active:scale-95">
            <ArrowLeft className="w-4 sm:w-5 h-4 sm:h-5"/>
          </button>
          <div style={{ background: S.white, border: `2px solid ${S.black}`, borderRadius: 10, padding: '4px 8px', boxShadow: `2px 2px 0 ${S.black}` }} className="hidden sm:flex items-center">
            <img src={logo} alt="Don de Chuy" className="h-7 sm:h-9 w-auto"/>
          </div>
          <div>
            <span className="font-black text-sm sm:text-lg block leading-tight" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 2, fontSize: 20 }}>VENTANA</span>
            <span className="text-[10px] sm:text-xs font-bold tracking-widest hidden sm:inline" style={{ color: 'rgba(26,13,0,0.55)' }}>★ KWIK-E-MART POS ★</span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 relative z-10">
          <div className="relative hidden sm:block" data-calc>
            <button onClick={() => setShowCalc(!showCalc)} style={{ padding: '8px 10px', borderRadius: 8, minWidth: 40, minHeight: 40, backgroundColor: showCalc ? S.black : 'rgba(26,13,0,0.12)', border: `2px solid ${S.black}`, color: showCalc ? S.yellow : S.black, boxShadow: showCalc ? 'none' : `2px 2px 0 ${S.black}` }} className="flex items-center justify-center active:scale-95">
              <Calculator className="w-4 sm:w-5 h-4 sm:h-5"/>
            </button>
            {showCalc && (
              <div className="absolute right-0 top-13 z-50 mt-1" data-calc>
                <MiniCalc/>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', borderRadius: 10, padding: 3, gap: 3, backgroundColor: 'rgba(26,13,0,0.1)', border: `2px solid rgba(26,13,0,0.2)` }}>
            <button onClick={() => setView('menu')} style={{ background: view === 'menu' ? S.black : 'transparent', color: view === 'menu' ? S.yellow : 'rgba(26,13,0,0.6)', borderRadius: 7, fontFamily: "'Bangers', cursive", letterSpacing: 1 }} className="px-2 sm:px-3 h-8 sm:h-9 text-[10px] sm:text-xs font-black transition-all active:scale-95">
              Menú
            </button>
            <button onClick={() => setView('orders')} style={{ background: view === 'orders' ? S.black : 'transparent', color: view === 'orders' ? S.yellow : 'rgba(26,13,0,0.6)', borderRadius: 7, position: 'relative', fontFamily: "'Bangers', cursive", letterSpacing: 1 }} className="px-2 sm:px-3 h-8 sm:h-9 text-[10px] sm:text-xs font-black transition-all active:scale-95">
              Pedidos
              {activeOrders.length > 0 && (
                <span style={{ position: 'absolute', top: -4, right: -4, backgroundColor: S.red, color: S.white, fontSize: 9, fontWeight: 900, border: `2px solid ${S.black}`, borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }} className="animate-bounce">
                  {activeOrders.length}
                </span>
              )}
            </button>
          </div>

          <button onClick={() => setCartOpen(true)}
            style={{ background: S.orange, border: `3px solid ${S.black}`, borderRadius: 10, boxShadow: `3px 3px 0 ${S.black}`, color: S.white, minWidth: 40, minHeight: 40, position: 'relative' }}
            className="lg:hidden p-2 sm:p-2.5 flex items-center justify-center active:scale-95">
            <ShoppingCart className="w-4 sm:w-5 h-4 sm:h-5"/>
            {cart.length > 0 && (
              <span style={{ position: 'absolute', top: -6, right: -6, background: S.red, color: S.white, fontSize: 9, fontWeight: 900, borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${S.black}` }} className="animate-bounce">
                {cart.length}
              </span>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 px-2 py-1.5 rounded-xl" style={{ background: 'rgba(26,13,0,0.12)', border: `2px solid rgba(26,13,0,0.25)` }}>
            <label style={{ cursor: 'pointer', position: 'relative' }}>
              <UserAvatar username={loggedInUser} photo={myPhoto} size={28}/>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }}/>
            </label>
            <span style={{ fontWeight: 900, fontSize: 13, color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>{loggedInUser}</span>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden" style={{ backgroundColor: S.bg }}>
          {view === 'menu' ? (
            <div className="flex-1 flex overflow-hidden" style={{ position: 'relative' }}>
              {/* Sala background */}
              <img src={salaBg} alt="" style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.12,pointerEvents:'none' }}/>

              {/* ── LEFT: menu grid ── */}
              <div className="flex-1 flex flex-col overflow-hidden" style={{ position:'relative', zIndex:1 }}>
                {/* Category tabs */}
                <div style={{ backgroundColor:'rgba(13,45,110,0.95)', borderBottom:`3px solid ${S.black}`, padding:'8px 8px 0' }}>
                  <div style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:8, scrollbarWidth:'none' }}>
                    {CATEGORIES.filter(c => KITCHEN_CATS.has(c)).map(cat => {
                      const active = selectedCat === cat;
                      return (
                        <button key={cat} onClick={() => setSelectedCat(cat)}
                          style={{
                            flexShrink:0, padding:'0 16px', height:48,
                            borderRadius:'10px 10px 0 0',
                            border:`3px solid ${active ? S.black : 'rgba(255,217,15,0.2)'}`,
                            borderBottom: active ? `3px solid ${S.yellow}` : '3px solid transparent',
                            background: active ? S.yellow : 'rgba(255,217,15,0.08)',
                            color: active ? S.black : 'rgba(255,217,15,0.65)',
                            fontFamily:"'Bangers',cursive", letterSpacing:1, fontSize:15, fontWeight:900,
                            cursor:'pointer', WebkitAppearance:'none', whiteSpace:'nowrap',
                            boxShadow: active ? `0 -1px 0 ${S.yellow}` : 'none',
                          }}
                          className="active:scale-95">
                          {CAT_EMOJI[cat]} {cat}
                        </button>
                      );
                    })}
                    <button onClick={() => setShowOtro(true)}
                      style={{ flexShrink:0, padding:'0 14px', height:48, borderRadius:'10px 10px 0 0', border:`3px dashed rgba(255,217,15,0.25)`, background:'rgba(255,217,15,0.05)', color:'rgba(255,217,15,0.35)', fontFamily:"'Bangers',cursive", letterSpacing:1, fontSize:14, cursor:'pointer', whiteSpace:'nowrap', WebkitAppearance:'none' }}
                      className="active:scale-95">
                      + OTRO
                    </button>
                  </div>
                </div>

                {/* Menu grid */}
                <div className="flex-1 overflow-auto" style={{ padding:10 }}>
                  <div style={{ display:'grid', gap:10, gridTemplateColumns:'repeat(auto-fill,minmax(115px,1fr))' }}>
                    {filteredItems.map((item, i) => (
                      <button key={i} onClick={() => addToCart(item)}
                        style={{
                          background: S.yellow, border:`3px solid ${S.black}`,
                          borderRadius:14, padding:'10px 11px', cursor:'pointer',
                          WebkitAppearance:'none', boxShadow:`4px 4px 0 ${S.black}`,
                          textAlign:'left', minHeight:82,
                          display:'flex', flexDirection:'column', justifyContent:'space-between',
                        }}
                        className="active:scale-95 transition-all">
                        <p style={{ color:S.black, fontSize:13, fontWeight:800, lineHeight:1.25, marginBottom:5 }} className="line-clamp-2">{item.name}</p>
                        <span style={{ display:'inline-block', background:S.orange, color:S.white, fontFamily:"'Bangers',cursive", letterSpacing:1, fontSize:15, padding:'2px 10px', borderRadius:20, border:`2px solid ${S.black}`, boxShadow:`2px 2px 0 ${S.black}` }}>
                          L.{item.price}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── RIGHT: Drinks panel ── */}
              <DrinkPanel onAdd={addToCart}/>
            </div>
          ) : (
            <OrdersView
              activeOrders={activeOrders}
              deliveredOrders={deliveredOrders}
              updateOrderStatus={updateOrderStatus}
              handleOrderPayment={handleOrderPayment}
              markItemReady={markItemReady}
              addItemsToOrder={addItemsToOrder}
              addTransaction={addTransaction}
            />
          )}
        </div>

        <div style={{ borderLeft: `3px solid ${S.black}` }} className="hidden lg:flex w-72 flex-col">
          {CartPanel}
        </div>
      </div>

      {/* Cart Drawer */}
      {cartOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setCartOpen(false)}/>
          <div style={{ borderLeft: `3px solid ${S.black}` }} className="fixed right-0 top-0 bottom-0 w-72 max-w-[90vw] shadow-2xl z-50 flex flex-col lg:hidden">
            {CartPanel}
          </div>
        </>
      )}

      {showOtro && <OtroModal onAdd={addToCart} onClose={() => setShowOtro(false)}/>}

      {showExtras && (
        <ExtrasModal items={extrasItems} activeOrders={orders.filter(o => o.status !== 'delivered')}
          onChargeNow={() => { setShowExtras(false); setQuickChargeItems(extrasItems); setShowQuickPay(true); }}
          onAddToOrder={id => { addItemsToOrder(id, extrasItems); setExtrasItems([]); setCart([]); setShowExtras(false); setCartOpen(false); }}
          onKeepInCart={() => { setShowExtras(false); setExtrasItems([]); }}
          onCancel={() => { setShowExtras(false); setExtrasItems([]); }}/>
      )}

      {showQuickPay && (
        <PaymentModal order={{ total: quickChargeItems.reduce((s, i) => s + i.price * i.quantity, 0), items: quickChargeItems }}
          extraItems={[]} onConfirm={confirmQuickCharge}
          onCancel={() => { setShowQuickPay(false); setQuickChargeItems([]); }}
          onAddDrink={() => {}}/>
      )}

      {payingOrder && (
        <PaymentModal order={payingOrder} extraItems={paymentExtras}
          onConfirm={confirmOrderPayment}
          onCancel={() => { setPayingOrderId(null); setPaymentExtras([]); }}
          onAddDrink={addDrinkToPayment}/>
      )}

      {autoChargeNotif && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-2 duration-300">
          <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 16, boxShadow: `4px 4px 0 ${S.black}` }} className="px-6 py-4 flex items-center gap-3 min-w-[280px]">
            <div style={{ width: 40, height: 40, borderRadius: 10, background: S.orange, border: `2px solid ${S.black}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle className="w-6 h-6" style={{ color: S.white }}/>
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>¡Cobrado!</p>
              <p className="text-xs" style={{ color: 'rgba(26,13,0,0.65)' }}>{autoChargeNotif.name} · L.{autoChargeNotif.price.toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
