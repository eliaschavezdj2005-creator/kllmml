import { useState, useMemo } from 'react';
import { useOrders, Transaction, DailySummary } from './OrderContext';
import {
  TrendingUp, DollarSign, ShoppingCart, Receipt, CreditCard,
  Menu, ArrowLeft, Trash2, Package, BarChart2, Filter, Wifi, WifiOff,
  ChevronDown, ChevronRight, Calendar, GlassWater, UtensilsCrossed,
  FileDown, X, Loader2
} from 'lucide-react';
import jsPDF from 'jspdf';
import { useNavigate } from 'react-router';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import logo from '../../imports/image-1.png';
import salaBg from '../../imports/image-23.png';

const S = {
  bg:      '#1E3F6B',
  bgDark:  '#162D52',
  bgMid:   '#2A5080',
  yellow:  '#FFD90F',
  orange:  '#FF6B35',
  red:     '#CC2200',
  black:   '#1A0D00',
  white:   '#FFFFFF',
  cream:   '#FFF8D6',
  muted:   'rgba(255,217,15,0.45)',
};

const CHART_COLORS = ['#FFD90F', '#FF6B35', '#CC2200', '#5B9FD4', '#66BB6A', '#9966FF'];

type TxFilter = 'all' | 'sale' | 'expense' | 'other-income' | 'card-close';

const TYPE_LABELS: Record<string, string> = {
  sale: 'Venta', expense: 'Gasto', 'other-income': 'Otra Ganancia', 'card-close': 'Cierre de Tarjeta',
};
const TYPE_COLORS: Record<string, string> = {
  sale: 'bg-yellow-100 text-yellow-800',
  expense: 'bg-red-100 text-red-700',
  'other-income': 'bg-green-100 text-green-700',
  'card-close': 'bg-blue-100 text-blue-700',
};

// ── Helper card ──────────────────────────────────────────────────────────────
function SCard({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, padding: 20, boxShadow: `4px 4px 0 ${S.black}`, ...style }}>
      {children}
    </div>
  );
}

function SInput({ style, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} style={{ width: '100%', padding: '11px 14px', borderRadius: 8, border: `2px solid ${S.black}`, backgroundColor: S.cream, color: S.black, outline: 'none', fontSize: 14, boxSizing: 'border-box', fontFamily: "'Nunito', sans-serif", ...style }}/>
  );
}

function SBtn({ children, onClick, style, disabled }: { children: React.ReactNode; onClick?: () => void; style?: React.CSSProperties; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ padding: '11px 16px', background: disabled ? '#CCC' : S.orange, color: S.white, fontWeight: 900, borderRadius: 8, border: `2px solid ${S.black}`, fontSize: 13, cursor: disabled ? 'not-allowed' : 'pointer', boxShadow: disabled ? 'none' : `2px 2px 0 ${S.black}`, fontFamily: "'Bangers', cursive", letterSpacing: 1, WebkitAppearance: 'none', ...style }}>
      {children}
    </button>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const {
    getTotalSales, getTotalExpenses, getOtherIncome, getNetProfit,
    addTransaction, transactions, deleteTransaction, orders, deleteOrder,
    connected, pendingCount, buildDailySummary, closeDayAndClean,
  } = useOrders();

  const [closingDay, setClosingDay] = useState<string | null>(null);
  const [closingLoading, setClosingLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [otherIncome, setOtherIncome] = useState('');
  const [otherIncomeDesc, setOtherIncomeDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseInvoice, setExpenseInvoice] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [paymentInvoice, setPaymentInvoice] = useState('');
  const [cardTotal, setCardTotal] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'dias'>('dashboard');
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});
  const toggleDay = (day: string) => setOpenDays(p => ({ ...p, [day]: !p[day] }));

  const handleAddOtherIncome = () => {
    const amount = parseFloat(otherIncome);
    if (amount > 0) { addTransaction({ amount, type: 'other-income', description: otherIncomeDesc.trim() || 'Otras Ganancias' }); setOtherIncome(''); setOtherIncomeDesc(''); }
  };
  const handleAddExpense = () => {
    const amount = parseFloat(expenseAmount);
    if (amount > 0 && expenseDescription.trim()) {
      const desc = expenseInvoice.trim() ? `${expenseDescription} | Factura: ${expenseInvoice}` : expenseDescription;
      addTransaction({ amount, type: 'expense', description: desc }); setExpenseAmount(''); setExpenseDescription(''); setExpenseInvoice('');
    }
  };
  const handleAddPayment = () => {
    const amount = parseFloat(paymentAmount);
    if (amount > 0 && paymentDescription.trim()) {
      const desc = paymentInvoice.trim() ? `PAGO: ${paymentDescription} | Factura: ${paymentInvoice}` : `PAGO: ${paymentDescription}`;
      addTransaction({ amount, type: 'expense', description: desc }); setPaymentAmount(''); setPaymentDescription(''); setPaymentInvoice('');
    }
  };
  const handleSaveCardTotal = () => {
    const amount = parseFloat(cardTotal);
    if (amount > 0) { addTransaction({ amount, type: 'card-close', description: 'Cierre de Tarjeta' }); setCardTotal(''); }
  };
  const handlePinSubmit = () => {
    if (pin === '34566543') { setIsAuthenticated(true); } else { alert('PIN incorrecto'); setPin(''); }
  };

  const salesByHour = useMemo(() => {
    const map: Record<number, number> = {};
    transactions.filter(t => t.type === 'sale').forEach(t => { const h = new Date(t.timestamp).getHours(); map[h] = (map[h] || 0) + t.amount; });
    return Array.from({ length: 24 }, (_, i) => ({ hour: `${i}:00`, ventas: map[i] || 0 })).filter(d => d.ventas > 0 || Object.keys(map).length === 0);
  }, [transactions]);

  const pieData = useMemo(() => [
    { name: 'Ventas', value: getTotalSales(), id: 'sales' },
    { name: 'Otras Ganancias', value: getOtherIncome(), id: 'other' },
    { name: 'Gastos', value: getTotalExpenses(), id: 'expenses' },
  ].filter(d => d.value > 0), [transactions]);

  const topProducts = useMemo(() => {
    const map: Record<string, { qty: number; cat: string }> = {};
    orders.forEach(o => o.items.forEach(item => { if (!map[item.name]) map[item.name] = { qty: 0, cat: item.category }; map[item.name].qty += item.quantity; }));
    return Object.entries(map).map(([name, { qty, cat }]) => ({ name, qty, cat })).sort((a, b) => b.qty - a.qty).slice(0, 8);
  }, [orders]);

  const topDrinks = useMemo(() => {
    const map: Record<string, number> = {};
    orders.forEach(o => o.items.filter(i => i.category === 'Bebidas').forEach(item => { map[item.name] = (map[item.name] || 0) + item.quantity; }));
    return Object.entries(map).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [orders]);

  const txByDay = useMemo(() => {
    const map: Record<string, Transaction[]> = {};
    transactions.forEach(t => {
      const day = new Date(t.timestamp).toLocaleDateString('es-HN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      if (!map[day]) map[day] = []; map[day].push(t);
    });
    return Object.entries(map).sort((a, b) => new Date(b[1][0].timestamp).getTime() - new Date(a[1][0].timestamp).getTime()).map(([day, txs]) => ({ day, txs: txs.slice().reverse(), total: txs.filter(t => t.type !== 'expense').reduce((s, t) => s + t.amount, 0), expenses: txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0) }));
  }, [transactions]);

  const filteredTransactions = useMemo(() => transactions.filter(t => txFilter === 'all' || t.type === txFilter).slice().reverse(), [transactions, txFilter]);
  const daysWithData = useMemo(() => { const days = new Set<string>(); transactions.forEach(t => days.add(t.timestamp.slice(0, 10))); orders.forEach(o => days.add(o.timestamp.slice(0, 10))); return Array.from(days).sort().reverse(); }, [transactions, orders]);

  const generatePDF = (summary: DailySummary) => {
    const doc = new jsPDF();
    const dateLabel = new Date(summary.date + 'T12:00:00').toLocaleDateString('es-HN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    doc.setFillColor(255, 217, 15);
    doc.rect(0, 0, 210, 35, 'F');
    doc.setFontSize(20); doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 13, 0);
    doc.text('DON DE CHUY BUSINESS', 105, 14, { align: 'center' });
    doc.setFontSize(11); doc.text('Resumen de Ventas Diario', 105, 23, { align: 'center' });
    doc.setFontSize(10); doc.setFont('helvetica', 'normal');
    doc.text(dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1), 105, 31, { align: 'center' });
    let y = 48;
    doc.setDrawColor(220, 220, 220); doc.setFillColor(252, 252, 252); doc.roundedRect(14, y, 182, 44, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(80, 80, 80);
    doc.text('Ventas totales:', 20, y + 10); doc.text('Otros ingresos:', 20, y + 20); doc.text('Gastos:', 20, y + 30); doc.text('GANANCIA NETA:', 20, y + 40);
    doc.setTextColor(34, 197, 94); doc.text(`L. ${summary.totalSales.toFixed(2)}`, 190, y + 10, { align: 'right' });
    doc.setTextColor(59, 130, 246); doc.text(`L. ${summary.otherIncome.toFixed(2)}`, 190, y + 20, { align: 'right' });
    doc.setTextColor(239, 68, 68); doc.text(`L. ${summary.totalExpenses.toFixed(2)}`, 190, y + 30, { align: 'right' });
    doc.setTextColor(26, 26, 26); doc.setFontSize(12); doc.text(`L. ${summary.netProfit.toFixed(2)}`, 190, y + 40, { align: 'right' });
    y += 56;
    if (summary.itemsSold.length > 0) {
      doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 26, 26); doc.text('Productos vendidos', 14, y); y += 7;
      doc.setFillColor(255, 217, 15); doc.rect(14, y, 182, 0.5, 'F'); y += 6; doc.setFontSize(9);
      summary.itemsSold.forEach((item, idx) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 248 : 255); doc.rect(14, y - 4, 182, 8, 'F');
        doc.setFont('helvetica', 'normal'); doc.setTextColor(50, 50, 50); doc.text(`${item.name}`, 18, y); doc.text(`x${item.qty}`, 140, y, { align: 'right' });
        doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 26, 26); doc.text(`L. ${item.total.toFixed(2)}`, 193, y, { align: 'right' }); y += 9;
      });
    }
    y += 6;
    if (summary.transactions.length > 0) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 26, 26); doc.text('Detalle de transacciones', 14, y); y += 7;
      doc.setFillColor(255, 217, 15); doc.rect(14, y, 182, 0.5, 'F'); y += 6;
      const txLabels: Record<string, string> = { sale: 'Venta', expense: 'Gasto', 'other-income': 'Otro Ingreso', 'card-close': 'Tarjeta' };
      summary.transactions.forEach((tx, idx) => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 248 : 255); doc.rect(14, y - 4, 182, 8, 'F');
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100, 100, 100);
        const hora = new Date(tx.timestamp).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' });
        doc.text(hora, 18, y); doc.text(txLabels[tx.type] || tx.type, 36, y);
        const desc = tx.description.length > 45 ? tx.description.slice(0, 42) + '...' : tx.description;
        doc.setTextColor(50, 50, 50); doc.text(desc, 62, y);
        const color = tx.type === 'expense' ? [239, 68, 68] : [34, 197, 94];
        doc.setTextColor(color[0], color[1], color[2]); doc.setFont('helvetica', 'bold');
        doc.text(`${tx.type === 'expense' ? '-' : '+'}L.${tx.amount.toFixed(2)}`, 193, y, { align: 'right' }); y += 9;
      });
    }
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(160, 160, 160); doc.setFont('helvetica', 'normal'); doc.text(`Don de Chuy Business • Generado: ${new Date().toLocaleString('es-HN')}`, 105, 292, { align: 'center' }); }
    doc.save(`DonDeChuy_${summary.date}.pdf`);
  };

  const handleCloseDay = async (date: string) => {
    const summary = buildDailySummary(date); generatePDF(summary);
    setClosingLoading(true); await closeDayAndClean(date); setClosingLoading(false); setClosingDay(null);
  };

  const tabBtnStyle = (active: boolean) => ({
    width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 12,
    background: active ? S.yellow : 'transparent',
    color: active ? S.black : 'rgba(255,217,15,0.55)',
    fontWeight: 900, fontSize: 14, border: active ? `2px solid ${S.black}` : '2px solid transparent',
    boxShadow: active ? `2px 2px 0 ${S.black}` : 'none',
    fontFamily: active ? "'Bangers', cursive" : "'Nunito', sans-serif",
    letterSpacing: active ? 1 : 0,
    cursor: 'pointer', transition: 'all 0.15s', WebkitAppearance: 'none' as const,
  });

  // ── Login ─────────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="h-screen flex" style={{ backgroundColor: S.bg }}>
        <div className="hidden md:flex md:w-2/5 flex-col items-center justify-center p-12 relative overflow-hidden" style={{ borderRight: `3px solid ${S.yellow}` }}>
          <img src={salaBg} alt="" style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover' }}/>
          <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.5)' }}/>
          <div style={{ position:'relative',zIndex:1,width:'100%',display:'flex',flexDirection:'column',alignItems:'center' }}>
          <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 16, padding: 24, marginBottom: 24, boxShadow: `6px 6px 0 ${S.black}` }}>
            <img src={logo} alt="Don de Chuy" style={{ width: 120, height: 'auto' }}/>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: S.yellow, marginBottom: 6, fontFamily: "'Bangers', cursive", letterSpacing: 2, textShadow: `2px 2px 0 ${S.black}` }}>Administración</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: S.yellow, border: `2px solid ${S.black}`, padding: '4px 16px', borderRadius: 6, boxShadow: `2px 2px 0 ${S.black}` }}>
            <span style={{ color: S.black, fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', fontWeight: 900, fontFamily: "'Bangers', cursive" }}>🌟 Don de Chuy 🌟</span>
          </div>
          </div>{/* /zIndex wrapper */}
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6" style={{ backgroundColor: S.bg }}>
          <button onClick={() => navigate('/')} className="self-start mb-8 flex items-center gap-2 text-sm" style={{ color: S.muted }}>
            <ArrowLeft className="w-4 h-4"/>Regresar
          </button>
          <div className="w-full max-w-sm">
            <div className="md:hidden text-center mb-8">
              <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 12, padding: 16, display: 'inline-block', marginBottom: 16, boxShadow: `4px 4px 0 ${S.black}` }}>
                <img src={logo} alt="Don de Chuy" style={{ width: 80, height: 'auto' }}/>
              </div>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 900, color: S.yellow, marginBottom: 4, fontFamily: "'Bangers', cursive", letterSpacing: 2, textShadow: `2px 2px 0 ${S.black}` }}>Acceso Admin</h2>
            <p style={{ color: S.muted, fontSize: 13, marginBottom: 24 }}>Introduce tu PIN para continuar</p>
            <div className="space-y-4">
              <input type="password" value={pin} onChange={e => setPin(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handlePinSubmit()}
                placeholder="● ● ● ● ● ● ● ●" maxLength={8}
                style={{ width: '100%', padding: '14px 16px', borderRadius: 10, border: `3px solid ${S.black}`, backgroundColor: S.cream, color: S.black, outline: 'none', textAlign: 'center', fontSize: 28, letterSpacing: '0.5em', fontFamily: 'monospace', boxSizing: 'border-box' }}/>
              <button onClick={handlePinSubmit} style={{ width: '100%', padding: '14px', background: S.yellow, color: S.black, fontWeight: 900, borderRadius: 10, border: `3px solid ${S.black}`, fontSize: 16, cursor: 'pointer', boxShadow: `4px 4px 0 ${S.black}`, WebkitAppearance: 'none', fontFamily: "'Bangers', cursive", letterSpacing: 2 }}>
                🍩 ENTRAR
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen" style={{ backgroundColor: S.bg }}>
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 overflow-hidden shrink-0`} style={{ backgroundColor: S.bgDark, borderRight: `3px solid rgba(255,217,15,0.25)`, boxShadow: '4px 0 24px rgba(0,0,0,0.4)' }}>
        <div className="p-5">
          <div style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 12, padding: 12, marginBottom: 20, boxShadow: `4px 4px 0 ${S.black}`, textAlign: 'center' }}>
            <img src={logo} alt="Don de Chuy" style={{ maxWidth: 160, height: 'auto', display: 'block', margin: '0 auto' }}/>
          </div>
          <nav className="space-y-2">
            <button style={tabBtnStyle(activeTab === 'dashboard')} onClick={() => setActiveTab('dashboard')}>
              <BarChart2 className="w-5 h-5 shrink-0"/>
              <span>Dashboard</span>
            </button>
            <button style={tabBtnStyle(activeTab === 'orders')} onClick={() => setActiveTab('orders')}>
              <Package className="w-5 h-5 shrink-0"/>
              <span>Gestión de Pedidos</span>
            </button>
            <button style={tabBtnStyle(activeTab === 'dias')} onClick={() => setActiveTab('dias')}>
              <Calendar className="w-5 h-5 shrink-0"/>
              <span>Historial por Día</span>
            </button>

            <div style={{ paddingTop: 16, marginTop: 16, borderTop: '1px solid rgba(255,217,15,0.15)' }}>
              <p style={{ fontSize: 10, color: 'rgba(255,217,15,0.25)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2, padding: '0 4px', marginBottom: 8 }}>Accesos Rápidos</p>
              <a href="/#/pos" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 10, color: 'rgba(255,217,15,0.5)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }} className="hover:text-yellow-300 hover:bg-white/5 transition-all">
                <ShoppingCart className="w-5 h-5"/>Ventana
              </a>
              <a href="/#/kitchen" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 10, color: 'rgba(255,217,15,0.5)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }} className="hover:text-yellow-300 hover:bg-white/5 transition-all">
                <Receipt className="w-5 h-5"/>Cocina (KDS)
              </a>
            </div>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto min-w-0" style={{ backgroundColor: S.bg }}>
        {/* Header */}
        <header style={{ background: S.yellow, borderBottom: `3px solid ${S.black}`, boxShadow: `0 4px 0 ${S.black}` }} className="px-6 py-4 flex items-center gap-4 sticky top-0 z-10">
          <button onClick={() => navigate('/')} style={{ padding: 8, borderRadius: 10, border: `2px solid ${S.black}`, background: 'rgba(26,13,0,0.1)', color: S.black, boxShadow: `2px 2px 0 ${S.black}` }} className="hover:opacity-80 transition-colors active:scale-95">
            <ArrowLeft className="w-5 h-5"/>
          </button>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ padding: 8, borderRadius: 10, border: `2px solid ${S.black}`, background: 'rgba(26,13,0,0.1)', color: S.black, boxShadow: `2px 2px 0 ${S.black}` }} className="hover:opacity-80 transition-colors active:scale-95">
            <Menu className="w-5 h-5"/>
          </button>
          <div style={{ background: S.white, border: `2px solid ${S.black}`, borderRadius: 10, padding: '6px 10px', boxShadow: `2px 2px 0 ${S.black}` }}>
            <img src={logo} alt="Don de Chuy" className="h-10 w-auto"/>
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: S.black, lineHeight: 1.2, fontFamily: "'Bangers', cursive", letterSpacing: 2 }}>Panel de Administración</h2>
            <p style={{ fontSize: 11, color: 'rgba(26,13,0,0.5)', letterSpacing: 1 }}>Don de Chuy Business</p>
          </div>
          <div className="ml-auto flex items-center gap-2" style={{ padding: '7px 12px', borderRadius: 8, backgroundColor: connected ? 'rgba(34,170,85,0.15)' : 'rgba(204,34,0,0.1)', border: `2px solid ${connected ? '#22AA55' : S.red}` }}>
            {connected
              ? <><Wifi className="w-4 h-4" style={{ color: '#22AA55' }}/><span style={{ fontSize: 11, color: '#166534', fontWeight: 800 }}>Conectado</span>{pendingCount > 0 && <span style={{ fontSize: 11, color: S.orange, fontWeight: 800 }}>({pendingCount})</span>}</>
              : <><WifiOff className="w-4 h-4 animate-pulse" style={{ color: S.red }}/><span style={{ fontSize: 11, color: S.red, fontWeight: 800 }}>Sin conexión</span>{pendingCount > 0 && <span style={{ fontSize: 11, color: S.red, fontWeight: 800 }}>· {pendingCount}</span>}</>
            }
          </div>
        </header>

        <div className="p-6 space-y-6">
          {activeTab === 'dashboard' ? (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Ventas', value: getTotalSales(), icon: DollarSign, color: S.orange, sub: 'En tiempo real' },
                  { label: 'Otros', value: getOtherIncome(), icon: TrendingUp, color: '#22AA55', sub: 'Tarjetas + Extras' },
                  { label: 'Gastos', value: getTotalExpenses(), icon: Receipt, color: S.red, sub: 'Proveedores' },
                  { label: 'Ganancia', value: getNetProfit(), icon: TrendingUp, color: S.bg, sub: 'Neto del día' },
                ].map(({ label, value, icon: Icon, color, sub }) => (
                  <SCard key={label}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <p style={{ fontSize: 10, fontWeight: 900, color: S.black, textTransform: 'uppercase', letterSpacing: 1, fontFamily: "'Bangers', cursive" }}>{label}</p>
                      <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: color, border: `2px solid ${S.black}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `2px 2px 0 ${S.black}` }}>
                        <Icon style={{ width: 18, height: 18, color: label === 'Ganancia' ? S.yellow : S.white }}/>
                      </div>
                    </div>
                    <p style={{ fontSize: 24, fontWeight: 900, color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>L.{value.toFixed(2)}</p>
                    <p style={{ fontSize: 10, color: 'rgba(26,13,0,0.5)', marginTop: 4 }}>{sub}</p>
                  </SCard>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <SCard style={{ gridColumn: 'span 2 / span 2' }}>
                  <h3 className="font-bold mb-5 flex items-center gap-2" style={{ color: S.black }}>
                    <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                      <BarChart2 className="w-5 h-5" style={{ color: S.white }}/>
                    </div>
                    Ventas por Hora
                  </h3>
                  {salesByHour.length === 0 || getTotalSales() === 0 ? (
                    <div style={{ height: 192, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(26,13,0,0.4)', fontSize: 14, background: 'rgba(26,13,0,0.05)', borderRadius: 10 }}>
                      Sin ventas registradas aún
                    </div>
                  ) : (
                    <div style={{ background: S.white, borderRadius: 12, padding: 12, border: `2px solid ${S.black}` }}>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={salesByHour} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={S.yellow} stopOpacity={1}/>
                              <stop offset="100%" stopColor={S.orange} stopOpacity={0.8}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,13,0,0.08)"/>
                          <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#666' }}/>
                          <YAxis tick={{ fontSize: 11, fill: '#666' }}/>
                          <Tooltip formatter={(v: number) => [`L.${v.toFixed(2)}`, 'Ventas']} contentStyle={{ borderRadius: '8px', border: `2px solid ${S.black}`, backgroundColor: S.yellow, color: S.black }}/>
                          <Bar dataKey="ventas" fill="url(#barGradient)" radius={[8, 8, 0, 0]} isAnimationActive={false}/>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </SCard>

                <SCard>
                  <h3 className="font-bold mb-5 flex items-center gap-2" style={{ color: S.black }}>
                    <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                      <TrendingUp className="w-5 h-5" style={{ color: S.white }}/>
                    </div>
                    Distribución
                  </h3>
                  {pieData.length === 0 ? (
                    <div style={{ height: 192, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(26,13,0,0.4)', fontSize: 14, background: 'rgba(26,13,0,0.05)', borderRadius: 10 }}>Sin datos</div>
                  ) : (
                    <>
                      <div style={{ background: S.white, borderRadius: 12, padding: 12, border: `2px solid ${S.black}` }}>
                        <ResponsiveContainer width="100%" height={160}>
                          <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value" isAnimationActive={false}>
                              {pieData.map((entry) => <Cell key={`pie-${entry.id}`} fill={CHART_COLORS[pieData.indexOf(entry) % CHART_COLORS.length]}/>)}
                            </Pie>
                            <Tooltip formatter={(v: number) => `L.${v.toFixed(2)}`} contentStyle={{ borderRadius: '8px', border: `2px solid ${S.black}`, backgroundColor: S.yellow, color: S.black }}/>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex flex-col gap-2 mt-4">
                        {pieData.map((entry, i) => (
                          <div key={`legend-${entry.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, background: S.cream, borderRadius: 8, padding: '8px 10px', border: `1px solid rgba(26,13,0,0.15)` }}>
                            <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0, border: `1px solid ${S.black}` }}/>
                            <span style={{ color: S.black, fontWeight: 600 }}>{entry.name}</span>
                            <span style={{ marginLeft: 'auto', fontWeight: 900, color: S.black }}>L.{entry.value.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </SCard>
              </div>

              {/* Top productos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {topProducts.length > 0 && (
                  <SCard>
                    <h3 className="font-bold mb-5 flex items-center gap-2" style={{ color: S.black }}>
                      <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                        <UtensilsCrossed className="w-5 h-5" style={{ color: S.white }}/>
                      </div>
                      Platos más vendidos
                    </h3>
                    <div style={{ background: S.white, borderRadius: 12, padding: 12, border: `2px solid ${S.black}` }}>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={topProducts} layout="vertical" margin={{ left: 8 }}>
                          <defs>
                            <linearGradient id="productGradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor={S.yellow} stopOpacity={1}/><stop offset="100%" stopColor={S.orange} stopOpacity={0.8}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" horizontal={false}/>
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#666' }}/>
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#666' }} width={110}/>
                          <Tooltip formatter={(v: number) => [`${v} uds`, 'Vendidos']} contentStyle={{ borderRadius: '8px', border: `2px solid ${S.black}`, backgroundColor: S.yellow, color: S.black }}/>
                          <Bar dataKey="qty" fill="url(#productGradient)" radius={[0, 8, 8, 0]} isAnimationActive={false}/>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </SCard>
                )}
                {topDrinks.length > 0 && (
                  <SCard>
                    <h3 className="font-bold mb-5 flex items-center gap-2" style={{ color: S.black }}>
                      <div style={{ padding: 8, background: '#2255BB', borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                        <GlassWater className="w-5 h-5" style={{ color: S.white }}/>
                      </div>
                      Bebidas más vendidas
                    </h3>
                    <div style={{ background: S.white, borderRadius: 12, padding: 12, border: `2px solid ${S.black}` }}>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={topDrinks} layout="vertical" margin={{ left: 8 }}>
                          <defs>
                            <linearGradient id="drinkGradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#5B9FD4" stopOpacity={1}/><stop offset="100%" stopColor="#2255BB" stopOpacity={0.8}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" horizontal={false}/>
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#666' }}/>
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#666' }} width={110}/>
                          <Tooltip formatter={(v: number) => [`${v} uds`, 'Vendidos']} contentStyle={{ borderRadius: '8px', border: `2px solid ${S.black}`, backgroundColor: S.yellow, color: S.black }}/>
                          <Bar dataKey="qty" fill="url(#drinkGradient)" radius={[0, 8, 8, 0]} isAnimationActive={false}/>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </SCard>
                )}
              </div>

              {/* Input Sections */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <SCard>
                  <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 17 }}>
                    <div style={{ padding: 8, background: '#22AA55', borderRadius: 10, border: `2px solid ${S.black}` }}><TrendingUp className="w-5 h-5" style={{ color: S.white }}/></div>
                    Otras Ganancias
                  </h3>
                  <div className="space-y-3">
                    <SInput type="text" value={otherIncomeDesc} onChange={e => setOtherIncomeDesc(e.target.value)} placeholder="Descripción"/>
                    <div className="flex gap-2">
                      <SInput type="number" value={otherIncome} onChange={e => setOtherIncome(e.target.value)} placeholder="Monto (L.)" style={{ flex: 1 }}/>
                      <SBtn onClick={handleAddOtherIncome}>+</SBtn>
                    </div>
                  </div>
                </SCard>

                <SCard>
                  <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 17 }}>
                    <div style={{ padding: 8, background: '#2255BB', borderRadius: 10, border: `2px solid ${S.black}` }}><CreditCard className="w-5 h-5" style={{ color: S.white }}/></div>
                    Cierre de Tarjeta
                  </h3>
                  <div className="flex gap-2 mt-7">
                    <SInput type="number" value={cardTotal} onChange={e => setCardTotal(e.target.value)} placeholder="Monto (L.)" style={{ flex: 1 }}/>
                    <SBtn onClick={handleSaveCardTotal}>Guardar</SBtn>
                  </div>
                </SCard>

                <SCard>
                  <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 17 }}>
                    <div style={{ padding: 8, background: S.red, borderRadius: 10, border: `2px solid ${S.black}` }}><Receipt className="w-5 h-5" style={{ color: S.white }}/></div>
                    Gastos / Proveedores
                  </h3>
                  <div className="space-y-3">
                    <SInput type="text" value={expenseDescription} onChange={e => setExpenseDescription(e.target.value)} placeholder="Descripción del gasto"/>
                    <SInput type="text" value={expenseInvoice} onChange={e => setExpenseInvoice(e.target.value)} placeholder="No. Factura (opcional)"/>
                    <div className="flex gap-2">
                      <SInput type="number" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="Monto (L.)" style={{ flex: 1 }}/>
                      <SBtn onClick={handleAddExpense} style={{ background: S.red }}>+</SBtn>
                    </div>
                  </div>
                </SCard>

                <SCard>
                  <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 17 }}>
                    <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}` }}><DollarSign className="w-5 h-5" style={{ color: S.white }}/></div>
                    Pagos (Descontar de una vez)
                  </h3>
                  <div className="space-y-3">
                    <SInput type="text" value={paymentDescription} onChange={e => setPaymentDescription(e.target.value)} placeholder="Descripción del pago"/>
                    <SInput type="text" value={paymentInvoice} onChange={e => setPaymentInvoice(e.target.value)} placeholder="No. Factura (opcional)"/>
                    <div className="flex gap-2">
                      <SInput type="number" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} placeholder="Monto a descontar (L.)" style={{ flex: 1 }}/>
                      <SBtn onClick={handleAddPayment}>Descontar</SBtn>
                    </div>
                  </div>
                </SCard>
              </div>
            </>
          ) : activeTab === 'orders' ? (
            <div className="space-y-6">
              <SCard>
                <h3 className="font-bold mb-5 flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 18 }}>
                  <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                    <Package className="w-5 h-5" style={{ color: S.white }}/>
                  </div>
                  Pedidos Activos
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ borderBottom: `2px solid ${S.black}` }}>
                        {['Pedido','Hora','Estado','Items','Total','Eliminar'].map(h => (
                          <th key={h} className={`p-3 font-bold ${h === 'Total' ? 'text-right' : h === 'Eliminar' ? 'text-center' : 'text-left'}`} style={{ color: S.black }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr><td colSpan={6} className="text-center p-8" style={{ color: 'rgba(26,13,0,0.4)' }}>No hay pedidos registrados</td></tr>
                      ) : orders.map(order => (
                        <tr key={order.id} style={{ borderBottom: `1px solid rgba(26,13,0,0.15)` }} className="hover:bg-black/5">
                          <td className="p-3 font-bold" style={{ color: S.black }}>{order.id}</td>
                          <td className="p-3" style={{ color: 'rgba(26,13,0,0.6)' }}>{new Date(order.timestamp).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}</td>
                          <td className="p-3">
                            <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 800, background: order.status === 'pending' ? 'rgba(245,158,11,0.2)' : order.status === 'preparing' ? 'rgba(59,130,246,0.2)' : order.status === 'ready' ? 'rgba(34,197,94,0.2)' : 'rgba(0,0,0,0.1)', color: order.status === 'pending' ? '#B45309' : order.status === 'preparing' ? '#1D4ED8' : order.status === 'ready' ? '#166534' : '#666' }}>
                              {order.status === 'pending' ? 'Pendiente' : order.status === 'preparing' ? 'Preparando' : order.status === 'ready' ? 'Listo' : 'Entregado'}
                            </span>
                          </td>
                          <td className="p-3">{order.items.map(item => <div key={item.id} className="text-xs" style={{ color: 'rgba(26,13,0,0.7)' }}>{item.quantity}x {item.name}</div>)}</td>
                          <td className="p-3 text-right font-bold" style={{ color: S.orange }}>L.{order.total.toFixed(2)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => { if (confirm(`¿Eliminar pedido ${order.id}?`)) deleteOrder(order.id); }}
                              style={{ padding: 8, borderRadius: 8, color: S.red, background: 'rgba(204,34,0,0.1)', border: `1px solid rgba(204,34,0,0.3)` }}
                              className="hover:opacity-80 transition-colors active:scale-95">
                              <Trash2 className="w-4 h-4"/>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SCard>

              <SCard>
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                  <h3 className="font-bold flex items-center gap-2" style={{ color: S.black, fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 18 }}>
                    <div style={{ padding: 8, background: S.orange, borderRadius: 10, border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                      <Filter className="w-5 h-5" style={{ color: S.white }}/>
                    </div>
                    Transacciones
                  </h3>
                  <div className="flex gap-1.5 flex-wrap">
                    {(['all', 'sale', 'expense', 'other-income', 'card-close'] as TxFilter[]).map(f => (
                      <button key={f} onClick={() => setTxFilter(f)}
                        style={{ padding: '6px 14px', borderRadius: 10, fontSize: 12, fontWeight: 800, background: txFilter === f ? S.black : 'rgba(26,13,0,0.1)', color: txFilter === f ? S.yellow : S.black, border: `2px solid ${txFilter === f ? S.black : 'rgba(26,13,0,0.2)'}`, cursor: 'pointer', WebkitAppearance: 'none', fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
                        className="active:scale-95">
                        {f === 'all' ? 'Todos' : TYPE_LABELS[f]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ borderBottom: `2px solid ${S.black}` }}>
                        {['Fecha/Hora','Tipo','Descripción','Monto','Eliminar'].map((h, i) => (
                          <th key={h} className={`p-3 font-bold ${i === 3 ? 'text-right' : i === 4 ? 'text-center' : 'text-left'}`} style={{ color: S.black }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.length === 0 ? (
                        <tr><td colSpan={5} className="text-center p-8" style={{ color: 'rgba(26,13,0,0.4)' }}>No hay transacciones</td></tr>
                      ) : filteredTransactions.map(tx => (
                        <tr key={tx.id} style={{ borderBottom: `1px solid rgba(26,13,0,0.12)` }} className="hover:bg-black/5">
                          <td className="p-3" style={{ color: 'rgba(26,13,0,0.5)' }}>{new Date(tx.timestamp).toLocaleString('es-HN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${TYPE_COLORS[tx.type] || 'bg-gray-100 text-gray-600'}`}>{TYPE_LABELS[tx.type] || tx.type}</span>
                          </td>
                          <td className="p-3" style={{ color: S.black }}>{tx.description}</td>
                          <td className="p-3 text-right font-bold" style={{ color: tx.type === 'expense' ? S.red : '#166534' }}>
                            {tx.type === 'expense' ? '-' : '+'}L.{tx.amount.toFixed(2)}
                          </td>
                          <td className="p-3 text-center">
                            <button onClick={() => { if (confirm('¿Eliminar esta transacción?')) deleteTransaction(tx.id); }}
                              style={{ padding: 6, borderRadius: 8, color: S.red, background: 'rgba(204,34,0,0.1)', border: `1px solid rgba(204,34,0,0.3)` }}
                              className="hover:opacity-80 active:scale-95">
                              <Trash2 className="w-4 h-4"/>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SCard>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-4">
                <div style={{ padding: 12, background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, boxShadow: `3px 3px 0 ${S.black}` }}>
                  <Calendar className="w-7 h-7" style={{ color: S.black }}/>
                </div>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 900, color: S.yellow, fontFamily: "'Bangers', cursive", letterSpacing: 2, textShadow: `2px 2px 0 ${S.black}` }}>Cierre por Día</h2>
                  <p style={{ fontSize: 12, color: S.muted }}>Descarga el PDF y limpia Supabase</p>
                </div>
              </div>

              {closingDay && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                  <div style={{ background: S.white, border: `3px solid ${S.black}`, borderRadius: 16, boxShadow: `6px 6px 0 ${S.black}` }} className="w-full max-w-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 style={{ fontWeight: 900, color: S.black, fontSize: 18, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>Cerrar día</h3>
                      <button onClick={() => setClosingDay(null)} style={{ padding: 6, borderRadius: 8, background: S.cream, border: `2px solid ${S.black}` }} className="active:scale-95">
                        <X className="w-5 h-5" style={{ color: S.black }}/>
                      </button>
                    </div>
                    {(() => {
                      const s = buildDailySummary(closingDay);
                      return (
                        <>
                          <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
                            {new Date(closingDay + 'T12:00:00').toLocaleDateString('es-HN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                          </p>
                          <div style={{ background: S.cream, borderRadius: 12, padding: 16, border: `2px solid ${S.black}`, marginBottom: 20 }} className="space-y-2 text-sm">
                            <div className="flex justify-between"><span style={{ color: '#555' }}>Ventas</span><span style={{ fontWeight: 900, color: '#166534' }}>L.{s.totalSales.toFixed(2)}</span></div>
                            <div className="flex justify-between"><span style={{ color: '#555' }}>Otros ingresos</span><span style={{ fontWeight: 900, color: '#1D4ED8' }}>L.{s.otherIncome.toFixed(2)}</span></div>
                            <div className="flex justify-between"><span style={{ color: '#555' }}>Gastos</span><span style={{ fontWeight: 900, color: S.red }}>L.{s.totalExpenses.toFixed(2)}</span></div>
                            <div style={{ borderTop: `2px solid ${S.black}` }} className="flex justify-between pt-2"><span style={{ fontWeight: 900, color: S.black }}>Ganancia neta</span><span style={{ fontWeight: 900, color: S.orange, fontSize: 15, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>L.{s.netProfit.toFixed(2)}</span></div>
                          </div>
                          <p style={{ fontSize: 11, color: '#B45309', background: 'rgba(245,158,11,0.12)', borderRadius: 10, padding: '10px 12px', marginBottom: 20, border: '1px solid rgba(245,158,11,0.4)' }}>
                            ⚠️ Se descargará el PDF y luego se eliminarán {s.transactions.length} transacciones de Supabase.
                          </p>
                          <button onClick={() => handleCloseDay(closingDay)} disabled={closingLoading}
                            style={{ width: '100%', padding: '12px', background: S.yellow, color: S.black, fontWeight: 900, borderRadius: 10, border: `3px solid ${S.black}`, fontSize: 14, cursor: 'pointer', boxShadow: `3px 3px 0 ${S.black}`, fontFamily: "'Bangers', cursive", letterSpacing: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                            className="disabled:opacity-60 active:scale-95">
                            {closingLoading ? <><Loader2 className="w-4 h-4 animate-spin"/>Limpiando...</> : <><FileDown className="w-4 h-4"/>Descargar PDF y cerrar día</>}
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              {daysWithData.length === 0 ? (
                <SCard>
                  <div style={{ textAlign: 'center', color: 'rgba(26,13,0,0.4)', padding: '32px 0' }}>Sin datos registrados</div>
                </SCard>
              ) : daysWithData.map(date => {
                const s = buildDailySummary(date);
                const label = new Date(date + 'T12:00:00').toLocaleDateString('es-HN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                return (
                  <div key={date} style={{ background: S.yellow, border: `3px solid ${S.black}`, borderRadius: 14, overflow: 'hidden', boxShadow: `4px 4px 0 ${S.black}` }}>
                    <button onClick={() => toggleDay(date)}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', cursor: 'pointer', background: 'none', border: 'none', WebkitAppearance: 'none' }}
                      className="hover:opacity-90 active:scale-[0.99]">
                      <div className="flex items-center gap-4">
                        <div style={{ padding: 8, borderRadius: 10, background: openDays[date] ? S.black : 'rgba(26,13,0,0.12)', border: `2px solid ${S.black}`, boxShadow: `2px 2px 0 ${S.black}` }}>
                          {openDays[date] ? <ChevronDown className="w-5 h-5" style={{ color: S.yellow }}/> : <ChevronRight className="w-5 h-5" style={{ color: S.black }}/>}
                        </div>
                        <div style={{ textAlign: 'left' }}>
                          <p style={{ fontWeight: 900, color: S.black, textTransform: 'capitalize', fontFamily: "'Bangers', cursive", letterSpacing: 1, fontSize: 15 }}>{label}</p>
                          <p style={{ fontSize: 11, color: 'rgba(26,13,0,0.5)' }}>{s.transactions.length} transacciones · {s.itemsSold.length} productos</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                          <p style={{ fontWeight: 900, color: '#166534' }}>+L.{s.totalSales.toFixed(2)}</p>
                          <p style={{ fontWeight: 900, color: S.orange, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>Neto: L.{s.netProfit.toFixed(2)}</p>
                        </div>
                        <button onClick={e => { e.stopPropagation(); setClosingDay(date); }}
                          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', background: S.black, color: S.yellow, fontWeight: 900, borderRadius: 8, border: `2px solid ${S.black}`, fontSize: 11, cursor: 'pointer', fontFamily: "'Bangers', cursive", letterSpacing: 1 }}
                          className="active:scale-95">
                          <FileDown className="w-4 h-4"/>PDF + Cerrar
                        </button>
                      </div>
                    </button>
                    {openDays[date] && (
                      <div style={{ borderTop: `2px solid ${S.black}`, background: S.white }}>
                        {s.itemsSold.length > 0 && (
                          <div style={{ padding: 16, borderBottom: `1px solid #EEE` }}>
                            <p style={{ fontSize: 11, fontWeight: 800, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Productos vendidos</p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {s.itemsSold.slice(0, 9).map(item => (
                                <div key={item.name} style={{ background: S.cream, borderRadius: 8, padding: '8px 10px', border: `1px solid rgba(26,13,0,0.15)` }} className="text-xs">
                                  <p className="font-bold truncate" style={{ color: S.black }}>{item.name}</p>
                                  <p style={{ color: '#777' }}>x{item.qty} · L.{item.total.toFixed(0)}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <table className="w-full text-sm">
                          <thead style={{ background: S.cream }}>
                            <tr>
                              {['Hora','Tipo','Descripción','Monto','×'].map((h, i) => (
                                <th key={h} className={`p-3 font-semibold text-xs ${i === 3 ? 'text-right' : i === 4 ? 'text-center' : 'text-left'}`} style={{ color: '#666' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {s.transactions.map(tx => (
                              <tr key={tx.id} style={{ borderTop: `1px solid #EEE` }} className="hover:bg-gray-50">
                                <td className="p-3 text-xs" style={{ color: '#999' }}>{new Date(tx.timestamp).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${TYPE_COLORS[tx.type] || 'bg-gray-100 text-gray-600'}`}>{TYPE_LABELS[tx.type] || tx.type}</span>
                                </td>
                                <td className="p-3 text-xs" style={{ color: '#555' }}>{tx.description}</td>
                                <td className="p-3 text-right font-bold text-xs" style={{ color: tx.type === 'expense' ? S.red : '#166534' }}>
                                  {tx.type === 'expense' ? '-' : '+'}L.{tx.amount.toFixed(2)}
                                </td>
                                <td className="p-3 text-center">
                                  <button onClick={() => { if (confirm('¿Eliminar?')) deleteTransaction(tx.id); }}
                                    style={{ padding: 4, borderRadius: 6, color: S.red, background: 'rgba(204,34,0,0.08)' }}
                                    className="hover:opacity-80 active:scale-95">
                                    <Trash2 className="w-3.5 h-3.5"/>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
