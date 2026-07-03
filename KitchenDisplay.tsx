import { useOrders, Order } from './OrderContext';
import { Clock, CheckCircle, ArrowLeft, Square, CheckSquare } from 'lucide-react';
import { useEffect, useState, memo, useCallback } from 'react';
import { useNavigate } from 'react-router';
import logo from '../../imports/image-1.png';

const S = {
  bg:      '#1A3A7A',
  bgDark:  '#0D2D6E',
  yellow:  '#FFD90F',
  orange:  '#FF5722',
  red:     '#D32F2F',
  black:   '#1A0D00',
  white:   '#FFFFFF',
  cream:   '#FFF8D6',
  muted:   'rgba(255,217,15,0.45)',
};

const USER_COLORS: Record<string, { header: string; badge: string; text: string }> = {
  'Quedadito1': { header:'#1A3FA8', badge:'#4A7AFF', text:S.white },
  'Quedadito2': { header:'#6B22CC', badge:'#9966FF', text:S.white },
  'WASHO':      { header:S.orange,  badge:'#FF8855', text:S.black },
  'WATA':       { header:'#166534', badge:'#22C55E', text:S.white },
  'elias':      { header:'#991B1B', badge:'#EF4444', text:S.white },
  'tias':       { header:'#9D174D', badge:'#EC4899', text:S.white },
};
const DEF_COLOR = { header: S.orange, badge: S.orange, text: S.black };

// ── Timer badge ────────────────────────────────────────────────────────────
function TimerBadge({ minutes }: { minutes: number }) {
  const isOk  = minutes < 6;
  const isWarn = minutes >= 6 && minutes < 12;
  const bg    = isOk ? 'rgba(34,170,85,0.18)' : isWarn ? 'rgba(245,158,11,0.2)' : 'rgba(204,34,0,0.2)';
  const col   = isOk ? '#22AA55' : isWarn ? '#D97706' : S.red;
  return (
    <div style={{ display:'flex', alignItems:'center', gap:4, padding:'4px 10px', borderRadius:20, background:bg, border:`2px solid ${col}` }}>
      <Clock style={{ width:11,height:11,color:col }}/>
      <span style={{ color:col, fontWeight:900, fontSize:12, fontFamily:"'Bangers', cursive", letterSpacing:1 }}>{minutes}m</span>
    </div>
  );
}

// ── Tarjeta de orden — memoizada para no re-renderizar todo ───────────────
const OrderKitchenCard = memo(function OrderKitchenCard({
  order, mins, onMark,
}: { order: Order; mins: number; onMark: (orderId:string, itemId:string)=>void }) {
  const uc = USER_COLORS[order.sentBy] || DEF_COLOR;
  const profiles: Record<string,string> = (() => { try { return JSON.parse(localStorage.getItem('ddc-profiles-v1') || '{}'); } catch { return {}; } })();
  const photo = profiles[order.sentBy];
  const checked = order.deliveredItems.length;
  const total   = order.items.length;
  const allDone = checked === total && total > 0;
  const progress = total > 0 ? (checked / total) * 100 : 0;

  const urgency = mins >= 15 ? S.red : mins >= 8 ? '#F59E0B' : S.black;

  return (
    <div style={{
      border: `3px solid ${urgency}`,
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: `5px 5px 0 ${urgency}`,
      transition: 'box-shadow 0.2s, border-color 0.2s',
    }}>
      {/* Header de color por usuario */}
      <div style={{ background: uc.header, padding:'10px 14px', borderBottom:`2px solid ${S.black}` }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <div style={{ fontFamily:"'Bangers', cursive", letterSpacing:2, fontSize:26, color:uc.text, lineHeight:1 }}>{order.id}</div>
            <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:4 }}>
              {photo
                ? <img src={photo} alt={order.sentBy} style={{ width:28,height:28,borderRadius:'50%',objectFit:'cover',border:`2px solid rgba(255,255,255,0.4)` }}/>
                : <div style={{ width:28,height:28,borderRadius:'50%',background:'#1B3054',border:`2px solid rgba(255,255,255,0.3)`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:900,color:'#FFD90F',fontFamily:"'Bangers',cursive" }}>{order.sentBy?.[0]?.toUpperCase()}</div>
              }
              <span style={{ fontSize:13, color: uc.text === '#1A0D00' ? 'rgba(26,13,0,0.7)' : 'rgba(255,255,255,0.8)', fontWeight:700 }}>{order.sentBy}</span>
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
            <TimerBadge minutes={mins}/>
            <div style={{ padding:'3px 10px', borderRadius:20, background:'rgba(0,0,0,0.25)', border:'1px solid rgba(255,255,255,0.2)' }}>
              <span style={{ fontSize:11, fontWeight:800, color:S.white }}>
                {order.status==='pending'?'⏳ Pendiente':order.status==='preparing'?'🍳 Preparando':'✅ Listo'}
              </span>
            </div>
          </div>
        </div>
        {/* Barra de progreso en el header */}
        <div style={{ marginTop:10, height:6, background:'rgba(255,255,255,0.2)', borderRadius:3, overflow:'hidden' }}>
          <div style={{ height:'100%', background:'rgba(255,255,255,0.9)', borderRadius:3, width:`${progress}%`, transition:'width 0.3s ease' }}/>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:4, fontSize:11, color: uc.text === S.black ? 'rgba(26,13,0,0.7)' : 'rgba(255,255,255,0.7)', fontWeight:700 }}>
          <span>{checked}/{total} ítems</span>
          {allDone && <span>🍩 ¡Listo!</span>}
        </div>
      </div>

      {/* Items */}
      <div style={{ background:S.white, padding:'8px 10px', display:'flex', flexDirection:'column', gap:5 }}>
        {order.items.map(item => {
          const done = order.deliveredItems.includes(item.id);
          return (
            <button
              key={item.id}
              onClick={() => onMark(order.id, item.id)}
              style={{
                display:'flex', alignItems:'center', gap:10,
                padding:'10px 12px', borderRadius:10, textAlign:'left',
                cursor:'pointer', border:`2px solid ${done ? uc.badge : '#E5E5E5'}`,
                background: done ? `${uc.header}14` : S.cream,
                transition:'background 0.15s, border-color 0.15s',
                WebkitAppearance:'none', width:'100%',
                // Sin outline en iOS
                outline:'none',
              }}
            >
              {done
                ? <CheckSquare style={{ width:22,height:22,color:uc.badge,flexShrink:0 }}/>
                : <Square     style={{ width:22,height:22,color:'#CCC',flexShrink:0 }}/>
              }
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ fontWeight:800, fontSize:19, lineHeight:1.25, color:done?'#AAA':S.black, textDecoration:done?'line-through':'none' }}>
                  {item.name}
                </p>
                {item.category && (
                  <p style={{ fontSize:13, color:'#999', marginTop:2 }}>{item.category}</p>
                )}
              </div>
              {/* Badge cantidad */}
              <div style={{
                width:36,height:36,borderRadius:'50%',
                background: done ? '#EEE' : uc.header,
                color: done ? '#BBB' : uc.text,
                fontWeight:900,display:'flex',alignItems:'center',justifyContent:'center',
                fontSize:16,flexShrink:0,border:`2px solid ${done?'#DDD':S.black}`,
                fontFamily:"'Bangers', cursive",
              }}>
                {item.quantity}
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        padding:'10px 14px', borderTop:`2px solid ${S.black}`,
        display:'flex', alignItems:'center', justifyContent:'center', gap:6,
        background: allDone ? uc.header : '#F5F5F5',
      }}>
        <CheckCircle style={{ width:14,height:14,color:allDone?uc.text:'#CCC' }}/>
        <span style={{
          fontSize:13,fontWeight:800,letterSpacing:allDone?1:0,
          color:allDone?uc.text:'#888',
          fontFamily:allDone?"'Bangers', cursive":'inherit',
        }}>
          {allDone ? '🍩 Entregar en Ventana' : checked>0 ? `En preparación · ${checked}/${total}` : 'Esperando inicio'}
        </span>
      </div>
    </div>
  );
});

// ── Componente principal ──────────────────────────────────────────────────
export default function KitchenDisplay() {
  const navigate    = useNavigate();
  const { orders, markItemReady } = useOrders();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000); // cada 10s, no 1s
    return () => clearInterval(t);
  }, []);

  const elapsed = useCallback((ts: string) =>
    Math.floor((now.getTime() - new Date(ts).getTime()) / 60000), [now]);

  const activeOrders = orders.filter(o => o.status !== 'delivered');

  return (
    <>
      <style>{`
        @keyframes donut-spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes card-pop {
          from { opacity:0; transform:scale(0.94) translateY(-6px); }
          to   { opacity:1; transform:scale(1) translateY(0); }
        }
      `}</style>

      <div style={{ minHeight:'100vh', background:`linear-gradient(180deg,${S.bg} 0%,#1A3560 100%)`, display:'flex', flexDirection:'column', fontFamily:"'Nunito',-apple-system,sans-serif" }}>

        {/* Header */}
        <header style={{ background:S.yellow, borderBottom:`3px solid ${S.black}`, boxShadow:`0 4px 0 ${S.black}`, padding:'10px 16px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <button onClick={()=>navigate('/')} style={{ padding:'7px 9px', borderRadius:8, background:'rgba(26,13,0,0.12)', border:`2px solid ${S.black}`, color:S.black, cursor:'pointer', display:'flex', alignItems:'center', boxShadow:`2px 2px 0 ${S.black}`, WebkitAppearance:'none' }}>
              <ArrowLeft style={{ width:18,height:18 }}/>
            </button>
            <div style={{ background:S.white, border:`2px solid ${S.black}`, borderRadius:10, padding:'4px 8px', boxShadow:`2px 2px 0 ${S.black}` }}>
              <img src={logo} alt="Don de Chuy" style={{ height:34,width:'auto' }}/>
            </div>
            <div>
              <h1 style={{ fontSize:20,fontWeight:900,color:S.black,fontFamily:"'Bangers',cursive",letterSpacing:2,lineHeight:1 }}>COCINA — KDS</h1>
              <p style={{ fontSize:10,color:'rgba(26,13,0,0.5)',letterSpacing:1,marginTop:1,fontWeight:700 }}>Órdenes de Springfield · Don de Chuy</p>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <p style={{ fontSize:26,fontWeight:900,color:S.black,fontFamily:"'Bangers',cursive",letterSpacing:2,lineHeight:1 }}>
              {now.toLocaleTimeString('es-HN',{hour:'2-digit',minute:'2-digit'})}
            </p>
            <p style={{ fontSize:10,color:'rgba(26,13,0,0.45)',marginTop:2,textTransform:'capitalize' }}>
              {now.toLocaleDateString('es-HN',{weekday:'short',month:'short',day:'numeric'})}
            </p>
          </div>
        </header>

        {/* Stats bar */}
        <div style={{ background:S.bgDark, borderBottom:`2px solid rgba(255,217,15,0.12)`, padding:'8px 16px', display:'flex', alignItems:'center', gap:20 }}>
          {[
            { dot:S.yellow, label:'Activos',     val:activeOrders.length },
            { dot:'#22C55E', label:'Listos',     val:orders.filter(o=>o.status==='ready').length },
            { dot:'rgba(255,217,15,0.2)', label:'Completados', val:orders.filter(o=>o.status==='delivered').length },
          ].map(({dot,label,val})=>(
            <div key={label} style={{ display:'flex',alignItems:'center',gap:6,fontSize:12 }}>
              <div style={{ width:8,height:8,borderRadius:'50%',background:dot }}/>
              <span style={{ color:'rgba(255,217,15,0.4)' }}>{label}:</span>
              <span style={{ fontWeight:900,color:S.yellow,fontFamily:"'Bangers',cursive",letterSpacing:1,fontSize:15 }}>{val}</span>
            </div>
          ))}
        </div>

        {/* Orders grid */}
        <div style={{ flex:1,padding:14,overflowY:'auto' }}>
          {activeOrders.length === 0 ? (
            <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:280,gap:16 }}>
              <div style={{ background:S.yellow,border:`3px solid ${S.black}`,borderRadius:16,padding:'24px 36px',textAlign:'center',boxShadow:`6px 6px 0 ${S.black}` }}>
                <p style={{ fontSize:40,marginBottom:8 }}>🍩</p>
                <p style={{ fontSize:18,fontWeight:900,color:S.black,fontFamily:"'Bangers',cursive",letterSpacing:2 }}>¡D'oh! Sin órdenes activas</p>
                <p style={{ fontSize:12,color:'rgba(26,13,0,0.45)',marginTop:6 }}>Las órdenes aparecerán aquí en tiempo real</p>
              </div>
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
              {activeOrders.map(order => (
                <div key={order.id} style={{ animation:'card-pop 0.25s ease-out' }}>
                  <OrderKitchenCard
                    order={order}
                    mins={elapsed(order.timestamp)}
                    onMark={markItemReady}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
