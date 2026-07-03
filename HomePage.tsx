import { useNavigate } from 'react-router';
import { ShoppingCart, ChefHat, Zap } from 'lucide-react';
import { useOrders } from './OrderContext';
import { useState } from 'react';
import logo from '../../imports/image-1.png';
import springfieldBg from '../../imports/image-24.png';

const S = {
  bg:       '#1E3F6B',
  bgMid:    '#2A5080',
  yellow:   '#FFD90F',
  orange:   '#FF6B35',
  red:      '#CC2200',
  black:    '#1A0D00',
  white:    '#FFFFFF',
  cream:    '#FFF8D6',
  blue:     '#5B9FD4',
  muted:    'rgba(255,217,15,0.45)',
};

function Donut({ size = 40, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100"
      style={spin ? { animation: 'donut-spin 5s linear infinite' } : {}}>
      <circle cx="50" cy="50" r="42" fill="#FFD08A" stroke={S.black} strokeWidth="3"/>
      <path d="M50 8 Q88 8 92 46 Q96 74 68 90 Q50 98 32 90 Q4 74 8 46 Q12 8 50 8Z"
        fill="#FF69B4" opacity="0.92"/>
      <rect x="33" y="20" width="9" height="3.5" rx="1.7" fill="#FF4444" transform="rotate(25 37 21)"/>
      <rect x="57" y="17" width="9" height="3.5" rx="1.7" fill="#44AAFF" transform="rotate(-18 61 18)"/>
      <rect x="72" y="34" width="8" height="3.5" rx="1.7" fill="#44CC44" transform="rotate(8 76 35)"/>
      <rect x="25" y="42" width="8" height="3.5" rx="1.7" fill="#FFCC00" transform="rotate(-28 29 43)"/>
      <rect x="54" y="28" width="7" height="3.5" rx="1.7" fill="#CC44FF" transform="rotate(12 57 29)"/>
      <rect x="38" y="55" width="8" height="3.5" rx="1.7" fill="#FF8C00" transform="rotate(-5 42 56)"/>
      <circle cx="50" cy="50" r="17" fill={S.bg} stroke={S.black} strokeWidth="3"/>
    </svg>
  );
}

function DuffCan({ size = 30, opacity = 1 }: { size?: number; opacity?: number }) {
  return (
    <svg width={size} height={size * 1.5} viewBox="0 0 40 60" style={{ opacity }}>
      <rect x="5" y="8" width="30" height="46" rx="4" fill={S.red} stroke={S.black} strokeWidth="2.5"/>
      <rect x="5" y="8" width="30" height="15" rx="4" fill="#EE3300"/>
      <rect x="11" y="14" width="18" height="10" rx="2" fill={S.yellow}/>
      <text x="20" y="22" textAnchor="middle" fontSize="5.5" fontWeight="900" fontFamily="'Bangers', Arial" fill={S.black}>DUFF</text>
      <ellipse cx="20" cy="8" rx="15" ry="4.5" fill="#EE3300" stroke={S.black} strokeWidth="2"/>
      <rect x="13" y="1.5" width="14" height="7" rx="3" fill="#CCCCCC" stroke={S.black} strokeWidth="1.5"/>
      <rect x="6" y="26" width="28" height="1.5" fill="rgba(0,0,0,0.15)" rx="1"/>
      <rect x="6" y="38" width="28" height="1.5" fill="rgba(0,0,0,0.12)" rx="1"/>
    </svg>
  );
}


export default function HomePage() {
  const navigate = useNavigate();
  const { connected, orders } = useOrders();
  const [logoTaps, setLogoTaps] = useState(0);
  const [flashActive, setFlashActive] = useState<string | null>(null);

  const handleLogoTap = () => {
    const next = logoTaps + 1;
    setLogoTaps(next);
    if (next >= 5) { navigate('/admin'); setLogoTaps(0); return; }
    setTimeout(() => setLogoTaps(0), 3000);
  };

  const handleNav = (route: string, color: string) => {
    setFlashActive(color);
    setTimeout(() => { setFlashActive(null); navigate(route); }, 450);
  };

  const activeCount = orders.filter(o => o.status !== 'delivered').length;
  const readyCount  = orders.filter(o => o.status === 'ready').length;

  return (
    <>
      <style>{`
        @keyframes donut-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes donut-bounce {
          0%,100% { transform: translateY(0px); }
          50%     { transform: translateY(-12px); }
        }
        @keyframes duff-float {
          0%,100% { transform: translateY(0) rotate(var(--r,0deg)); }
          50%     { transform: translateY(-8px) rotate(var(--r,0deg)); }
        }
        @keyframes flash-in { 0%{opacity:0} 30%{opacity:1} 100%{opacity:0} }
        @keyframes springfield-pulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(255,217,15,0.5), 4px 4px 0 #1A0D00; }
          50%     { box-shadow: 0 0 24px 6px rgba(255,217,15,0.35), 4px 4px 0 #1A0D00; }
        }
        .nav-btn:active { transform: translate(2px,2px) scale(0.97); }
        .bounce-btn:active { transform: scale(0.94); }
      `}</style>

      {/* Flash overlay */}
      {flashActive && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100, pointerEvents: 'none',
          background: flashActive,
          animation: 'flash-in 0.45s ease-out forwards',
        }}/>
      )}

      <div style={{
        minHeight: '100vh',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '20px 16px', position: 'relative', overflow: 'hidden',
        fontFamily: "'Nunito', -apple-system, sans-serif",
      }}>

        {/* ── SPRINGFIELD LIVING ROOM BACKGROUND ── */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <img src={springfieldBg} alt="Sala de los Simpson"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}/>
          {/* Dark overlay for readability */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0.5) 100%)' }}/>
        </div>

        {/* Decorative Duff cans */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '18%', left: 8, '--r': '-15deg' } as React.CSSProperties}>
            <DuffCan size={26} opacity={0.35}/>
          </div>
          <div style={{ position: 'absolute', top: '22%', right: 10, '--r': '20deg' } as React.CSSProperties}>
            <DuffCan size={22} opacity={0.3}/>
          </div>
          {/* Floating donuts */}
          {[{l:'12%',t:'75%',s:20},{l:'82%',t:'68%',s:16},{l:'5%',t:'55%',s:14},{l:'90%',t:'40%',s:18}].map((p,i) => (
            <div key={i} style={{
              position: 'absolute', left: p.l, top: p.t, opacity: 0.25,
              animation: `donut-bounce ${3+i*0.7}s ease-in-out ${i*0.5}s infinite`,
            }}>
              <Donut size={p.s}/>
            </div>
          ))}
        </div>

        {/* ── CONTENT ── */}
        <div style={{ position: 'relative', width: '100%', maxWidth: 420, zIndex: 10 }}>

          {/* ── LOGO / Donut ring ── */}
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div onClick={handleLogoTap} style={{
              display: 'inline-block', cursor: 'pointer', userSelect: 'none',
              marginBottom: 14, position: 'relative',
            }}>
              <div style={{ position: 'relative', width: 200, height: 200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Spinning donut ring — grande */}
                <div style={{ position: 'absolute', inset: 0, animation: 'donut-spin 10s linear infinite' }}>
                  <Donut size={200}/>
                </div>
                {/* Logo in center — cabe en el agujero de la dona */}
                <div style={{
                  position: 'absolute', width: 90, height: 90, borderRadius: '50%',
                  background: 'rgba(30,63,107,0.85)',
                  border: `3px solid ${S.black}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 0 0 2px ${S.yellow}, 0 4px 20px rgba(0,0,0,0.4)`,
                  zIndex: 2,
                }}>
                  <img src={logo} alt="Don de Chuy" style={{ width: 70, height: 'auto' }}/>
                </div>
              </div>
            </div>

            <h1 style={{
              fontSize: 34, fontWeight: 900, color: S.yellow, marginBottom: 6,
              fontFamily: "'Bangers', cursive", letterSpacing: 2,
              textShadow: `3px 3px 0 ${S.black}`,
            }}>
              Don de Chuy
            </h1>

            {/* Springfield sign */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: S.yellow,
              border: `3px solid ${S.black}`,
              borderRadius: 6,
              padding: '5px 18px', marginBottom: 6,
              boxShadow: `3px 3px 0 ${S.black}`,
            }}>
              <span style={{ color: S.black, fontWeight: 900, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontFamily: "'Bangers', cursive" }}>
                🌟 Springfield, USA 🌟
              </span>
            </div>

            <p style={{ color: S.muted, fontSize: 10, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
              Sistema POS · Kwik-E-Mart Style
            </p>
          </div>

          {/* ── Status ── */}
          <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'center' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 8,
              backgroundColor: connected ? 'rgba(102,187,106,0.15)' : 'rgba(255,217,15,0.1)',
              border: `2px solid ${connected ? '#66BB6A' : 'rgba(255,217,15,0.4)'}`,
              boxShadow: connected ? '0 0 8px rgba(102,187,106,0.3)' : 'none',
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                backgroundColor: connected ? '#66BB6A' : S.yellow,
                boxShadow: connected ? '0 0 8px #66BB6A' : `0 0 10px ${S.yellow}`,
              }}/>
              <span style={{ color: connected ? '#A5D6A7' : S.yellow, fontWeight: 800, fontSize: 12, letterSpacing: 1 }}>
                {connected ? '🍩 ¡Conectado a Springfield!' : '📺 Conectando con el Sr. Burns...'}
              </span>
            </div>
          </div>

          {/* ── MAIN BUTTONS ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>

            {/* VENTANA */}
            <button className="nav-btn" onClick={() => handleNav('/pos', 'rgba(255,217,15,0.4)')} style={{
              position: 'relative', overflow: 'hidden',
              background: `linear-gradient(160deg, #FFD90F 0%, #FFE033 50%, #FFD90F 100%)`,
              border: `3px solid ${S.black}`,
              borderRadius: 14, padding: '18px 12px 16px',
              cursor: 'pointer', minHeight: 168,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 10,
              WebkitAppearance: 'none', transition: 'transform 0.12s, box-shadow 0.12s',
              boxShadow: `4px 4px 0 ${S.black}`,
            }}>
              <div style={{ position: 'absolute', top: 6, right: 8, fontSize: 44, opacity: 0.08, fontFamily: 'Bangers', userSelect: 'none', color: S.black }}>$</div>

              <div style={{ position: 'absolute', top: 6, left: 8, opacity: 0.3 }}>
                <Donut size={24}/>
              </div>

              <div style={{
                width: 60, height: 60, borderRadius: 12,
                background: `linear-gradient(135deg, ${S.orange} 0%, #CC4400 100%)`,
                border: `3px solid ${S.black}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `3px 3px 0 ${S.black}`,
                animation: 'springfield-pulse 2.5s ease-in-out infinite',
              }}>
                <ShoppingCart style={{ width: 28, height: 28, color: S.white }}/>
              </div>

              <div style={{ textAlign: 'center' }}>
                <p style={{ color: 'rgba(26,13,0,0.5)', fontSize: 9, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 2, fontFamily: "'Bangers', cursive" }}>Kwik-E-Mart</p>
                <p style={{ color: S.black, fontWeight: 900, fontSize: 18, lineHeight: 1, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>VENTANA</p>
                <p style={{ color: 'rgba(26,13,0,0.55)', fontSize: 10, fontWeight: 700, marginTop: 2 }}>Punto de Venta</p>
              </div>
            </button>

            {/* COCINA */}
            <button className="nav-btn" onClick={() => handleNav('/kitchen', 'rgba(255,107,53,0.35)')} style={{
              position: 'relative', overflow: 'hidden',
              background: `linear-gradient(160deg, #FF6B35 0%, #FF8555 50%, #FF6B35 100%)`,
              border: `3px solid ${S.black}`,
              borderRadius: 14, padding: '18px 12px 16px',
              cursor: 'pointer', minHeight: 168,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 10,
              WebkitAppearance: 'none', transition: 'transform 0.12s, box-shadow 0.12s',
              boxShadow: `4px 4px 0 ${S.black}`,
            }}>
              <div style={{ position: 'absolute', top: 6, right: 8, fontSize: 44, opacity: 0.12, fontFamily: 'Bangers', userSelect: 'none', color: S.black }}>🍳</div>

              {readyCount > 0 && (
                <div style={{
                  position: 'absolute', top: -6, right: -6, zIndex: 10,
                  width: 26, height: 26, borderRadius: '50%',
                  background: S.red,
                  border: `3px solid ${S.black}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: S.white, fontWeight: 900, fontSize: 11,
                  boxShadow: `2px 2px 0 ${S.black}`,
                }}>{readyCount}</div>
              )}

              <div style={{ position: 'absolute', top: 6, left: 8, opacity: 0.3 }}>
                <DuffCan size={22}/>
              </div>

              <div style={{
                width: 60, height: 60, borderRadius: 12,
                background: `linear-gradient(135deg, #FFD90F 0%, #FFAA00 100%)`,
                border: `3px solid ${S.black}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `3px 3px 0 ${S.black}`,
              }}>
                <ChefHat style={{ width: 28, height: 28, color: S.black }}/>
              </div>

              <div style={{ textAlign: 'center' }}>
                <p style={{ color: 'rgba(26,13,0,0.55)', fontSize: 9, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 2, fontFamily: "'Bangers', cursive" }}>Restaurante</p>
                <p style={{ color: S.black, fontWeight: 900, fontSize: 18, lineHeight: 1, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>COCINA</p>
                <p style={{ color: 'rgba(26,13,0,0.6)', fontSize: 10, fontWeight: 700, marginTop: 2 }}>Display KDS</p>
              </div>
            </button>
          </div>

          {/* ── Pedidos activos ── */}
          {activeCount > 0 && (
            <button className="bounce-btn" onClick={() => navigate('/pos')} style={{
              width: '100%', marginBottom: 12,
              background: `linear-gradient(90deg, rgba(255,217,15,0.08) 0%, rgba(255,217,15,0.15) 50%, rgba(255,217,15,0.08) 100%)`,
              border: `2px solid ${S.yellow}`,
              borderRadius: 10, padding: '10px 14px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              WebkitAppearance: 'none', transition: 'transform 0.12s',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 8,
                  background: 'rgba(255,217,15,0.18)',
                  border: `2px solid ${S.yellow}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Zap style={{ width: 16, height: 16, color: S.yellow }}/>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ color: S.yellow, fontWeight: 800, fontSize: 12, lineHeight: 1.2, fontFamily: "'Bangers', cursive", letterSpacing: 1 }}>
                    {activeCount} pedido{activeCount !== 1 ? 's' : ''} activo{activeCount !== 1 ? 's' : ''}
                  </p>
                  <p style={{ color: S.muted, fontSize: 10, marginTop: 1 }}>¡D'oh! Ver pedidos</p>
                </div>
              </div>
              <span style={{ color: S.yellow, fontSize: 16 }}>→</span>
            </button>
          )}

          {/* ── Footer ── */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }}>
            <div style={{ flex: 1, height: 2, background: `linear-gradient(90deg, transparent, ${S.yellow}30)` }}/>
            <Donut size={18}/>
            <span style={{ color: 'rgba(255,217,15,0.35)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', fontFamily: "'Bangers', cursive" }}>Springfield POS · Est. 1989</span>
            <Donut size={18}/>
            <div style={{ flex: 1, height: 2, background: `linear-gradient(90deg, ${S.yellow}30, transparent)` }}/>
          </div>
        </div>
      </div>
    </>
  );
}
