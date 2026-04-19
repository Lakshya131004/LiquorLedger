import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─── Data ─────────────────────────────────────────────── */
const FEATURES = [
  { icon: '📦', title: 'Smart Inventory', desc: 'Real-time stock tracking with low-stock alerts and barcode support across all product categories.' },
  { icon: '🧾', title: 'POS Billing', desc: 'Lightning-fast point-of-sale with cart management, GST calculation, and instant invoice generation.' },
  { icon: '📷', title: 'Barcode Scanner', desc: 'Scan product barcodes via webcam to instantly add items to the cart — no manual typing needed.' },
  { icon: '📊', title: 'Sales Reports', desc: 'Daily & weekly sales analytics with charts, top-selling products, and transaction history.' },
  { icon: '💹', title: 'Profit Tracking', desc: 'Monitor margins per product, overall profit trends, and identify your most profitable items.' },
  { icon: '🔐', title: 'Role-Based Access', desc: 'Admin controls everything; Staff access is limited to billing — keeping your data secure.' },
];

const CATEGORIES = [
  { name: 'Whisky', icon: '🥃', color: 'from-amber-900/60 to-amber-700/30', border: 'border-amber-700/40' },
  { name: 'Scotch', icon: '🍶', color: 'from-yellow-900/60 to-yellow-700/30', border: 'border-yellow-700/40' },
  { name: 'Wine', icon: '🍷', color: 'from-red-900/60 to-red-700/30', border: 'border-red-700/40' },
  { name: 'Beer', icon: '🍺', color: 'from-green-900/60 to-green-700/30', border: 'border-green-700/40' },
  { name: 'Vodka', icon: '🫙', color: 'from-blue-900/60 to-blue-700/30', border: 'border-blue-700/40' },
  { name: 'Rum', icon: '🍹', color: 'from-orange-900/60 to-orange-700/30', border: 'border-orange-700/40' },
  { name: 'Gin', icon: '🌿', color: 'from-teal-900/60 to-teal-700/30', border: 'border-teal-700/40' },
  { name: 'Brandy', icon: '🍸', color: 'from-purple-900/60 to-purple-700/30', border: 'border-purple-700/40' },
];

const STATS = [
  { value: '500+', label: 'Products Managed' },
  { value: '99.9%', label: 'Uptime' },
  { value: '< 1s', label: 'Billing Speed' },
  { value: '18%', label: 'GST Auto-Calculated' },
];

/* ─── Floating particle ─────────────────────────────────── */
const Particle = ({ style }) => (
  <div
    className="absolute rounded-full opacity-20 pointer-events-none"
    style={style}
  />
);

/* ─── Intersection-observer fade-in hook ─────────────────── */
const useFadeIn = () => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.15 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
};

/* ─── Section wrapper with scroll-triggered reveal ─────── */
const Section = ({ children, className = '' }) => {
  const { ref, visible } = useFadeIn();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className}`}
    >
      {children}
    </div>
  );
};

/* ─── Main landing page ─────────────────────────────────── */
export default function Landing() {
  const navigate = useNavigate();
  const [heroVisible, setHeroVisible] = useState(false);
  const [typedText, setTypedText] = useState('');
  const fullText = 'Premium Spirits. Smart Management.';

  // Hero entrance
  useEffect(() => {
    const t = setTimeout(() => setHeroVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  // Typewriter effect
  useEffect(() => {
    if (!heroVisible) return;
    let i = 0;
    const interval = setInterval(() => {
      setTypedText(fullText.slice(0, i + 1));
      i++;
      if (i >= fullText.length) clearInterval(interval);
    }, 45);
    return () => clearInterval(interval);
  }, [heroVisible]);

  // Generate stable particles
  const particles = useRef(
    Array.from({ length: 18 }, (_, i) => ({
      key: i,
      width: `${12 + (i * 7) % 24}px`,
      height: `${12 + (i * 7) % 24}px`,
      left: `${(i * 17 + 5) % 95}%`,
      top: `${(i * 13 + 8) % 85}%`,
      background: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#b45309' : '#78350f',
      animationDuration: `${6 + (i % 5) * 2}s`,
      animationDelay: `${(i * 0.4) % 3}s`,
      animation: `float${(i % 3) + 1} ${6 + (i % 5) * 2}s ease-in-out ${(i * 0.4) % 3}s infinite`,
    }))
  ).current;

  return (
    <div className="min-h-screen bg-gray-950 overflow-x-hidden">

      {/* ── Keyframes injected via style tag ── */}
      <style>{`
        @keyframes float1 {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-24px) rotate(180deg); }
        }
        @keyframes float2 {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          33% { transform: translateY(-16px) translateX(10px); }
          66% { transform: translateY(8px) translateX(-10px); }
        }
        @keyframes float3 {
          0%, 100% { transform: scale(1) rotate(0deg); }
          50% { transform: scale(1.4) rotate(90deg); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(245,158,11,0.3), 0 0 60px rgba(245,158,11,0.1); }
          50% { box-shadow: 0 0 40px rgba(245,158,11,0.6), 0 0 100px rgba(245,158,11,0.2); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes width-grow {
          from { width: 0; }
          to { width: 80px; }
        }
        .shimmer-text {
          background: linear-gradient(90deg, #f59e0b 0%, #fde68a 40%, #f59e0b 60%, #b45309 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmer 3s linear infinite;
        }
        .glow-card {
          transition: all 0.3s ease;
        }
        .glow-card:hover {
          animation: glow-pulse 2s ease-in-out infinite;
          transform: translateY(-4px);
        }
        .spin-ring {
          animation: spin-slow 12s linear infinite;
        }
        .bounce-icon {
          animation: bounce-subtle 3s ease-in-out infinite;
        }
        .divider-line {
          animation: width-grow 1s ease-out forwards;
        }
      `}</style>

      {/* ══════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-4">

        {/* Background gradient blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950" />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-600/8 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/6 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-700/4 rounded-full blur-3xl" />
        </div>

        {/* Floating particles */}
        {particles.map((p) => (
          <Particle
            key={p.key}
            style={{
              width: p.width, height: p.height,
              left: p.left, top: p.top,
              background: p.background,
              animation: p.animation,
            }}
          />
        ))}

        {/* Hero content */}
        <div className={`relative z-10 text-center max-w-4xl mx-auto transition-all duration-1000 ${heroVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>

          {/* Spinning ring logo */}
          <div className="relative w-32 h-32 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-500/30 spin-ring" />
            <div className="absolute inset-3 rounded-full border border-amber-600/20" />
            <div
              className="absolute inset-0 flex items-center justify-center rounded-full bounce-icon"
              style={{ animation: 'bounce-subtle 3s ease-in-out infinite, glow-pulse 2s ease-in-out infinite' }}
            >
              <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-700 rounded-2xl flex items-center justify-center text-4xl shadow-2xl shadow-amber-500/40">
                🍷
              </div>
            </div>
          </div>

          {/* Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium mb-6 transition-all duration-700 delay-200 ${heroVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Complete Liquor Shop Management System
          </div>

          {/* Main heading */}
          <h1 className={`text-5xl sm:text-6xl lg:text-7xl font-black mb-4 leading-tight transition-all duration-700 delay-300 ${heroVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <span className="text-gray-100">THE LIQUOR</span>
            <br />
            <span className="shimmer-text">SHOP</span>
          </h1>

          {/* Typewriter subtitle */}
          <p className={`text-xl sm:text-2xl text-gray-400 mb-8 h-8 transition-all duration-700 delay-500 ${heroVisible ? 'opacity-100' : 'opacity-0'}`}>
            {typedText}
            <span className="inline-block w-0.5 h-6 bg-amber-400 ml-1 animate-pulse align-middle" />
          </p>

          {/* CTA buttons */}
          <div className={`flex flex-col sm:flex-row items-center justify-center gap-4 transition-all duration-700 delay-700 ${heroVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <button
              onClick={() => navigate('/login')}
              className="group relative px-8 py-4 bg-amber-500 hover:bg-amber-400 text-gray-950 font-black text-lg rounded-xl shadow-2xl shadow-amber-500/30 hover:shadow-amber-400/50 transition-all duration-300 hover:scale-105 active:scale-95"
            >
              <span className="relative z-10 flex items-center gap-2">
                🚀 Get Started
                <span className="group-hover:translate-x-1 transition-transform duration-200">→</span>
              </span>
            </button>
            <button
              onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 font-semibold text-lg rounded-xl border border-gray-700 hover:border-gray-600 transition-all duration-300 hover:scale-105"
            >
              Explore Features ↓
            </button>
          </div>

          {/* Scroll indicator */}
          <div className="mt-16 flex flex-col items-center gap-2 text-gray-600 animate-bounce">
            <span className="text-xs tracking-widest uppercase">Scroll to explore</span>
            <div className="w-5 h-9 border-2 border-gray-700 rounded-full flex items-start justify-center pt-1.5">
              <div className="w-1 h-2 bg-amber-500 rounded-full animate-bounce" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          STATS BAR
      ══════════════════════════════════════ */}
      <Section>
        <div className="bg-gradient-to-r from-amber-900/20 via-amber-800/10 to-amber-900/20 border-y border-amber-700/20 py-10 px-4">
          <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
            {STATS.map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl sm:text-4xl font-black shimmer-text">{s.value}</p>
                <p className="text-sm text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════
          ABOUT SECTION
      ══════════════════════════════════════ */}
      <Section>
        <div className="max-w-6xl mx-auto px-4 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Text */}
            <div>
              <p className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-3">About The System</p>
              <h2 className="text-4xl font-black text-gray-100 leading-tight mb-6">
                Everything Your<br />
                <span className="shimmer-text">Liquor Shop Needs</span>
              </h2>
              <div className="w-20 h-0.5 bg-amber-500 mb-6 divider-line" />
              <p className="text-gray-400 leading-relaxed mb-4">
                Managing a liquor shop is complex — multiple product categories, ever-changing stock levels, strict GST compliance, and the need for fast billing. Our system brings it all together in one sleek, dark-themed dashboard.
              </p>
              <p className="text-gray-500 leading-relaxed mb-8">
                Built for shop owners and staff alike, it features role-based access so your admin controls everything — from inventory to profit reports — while billing staff stay focused on serving customers quickly.
              </p>
              <div className="flex flex-wrap gap-3">
                {['GST Ready', 'Barcode Scanning', 'PDF Invoices', 'Profit Analytics', 'Low Stock Alerts', 'Role-Based Access'].map((tag) => (
                  <span key={tag} className="px-3 py-1 bg-amber-900/30 border border-amber-700/30 text-amber-400 text-xs font-medium rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Visual card */}
            <div className="relative">
              {/* Background decorations */}
              <div className="absolute -inset-4 bg-amber-500/5 rounded-3xl blur-xl" />
              <div className="relative bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-2xl">
                {/* Fake POS UI preview */}
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-800">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                  <span className="text-xs text-gray-600 font-mono">POS Terminal</span>
                </div>
                <div className="space-y-3">
                  {[
                    { name: 'Royal Stag 750ml', qty: 2, price: '₹1,480' },
                    { name: 'Kingfisher Strong', qty: 6, price: '₹720' },
                    { name: 'Johnnie Walker Red', qty: 1, price: '₹2,800' },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2.5">
                      <div>
                        <p className="text-sm font-medium text-gray-200">{item.name}</p>
                        <p className="text-xs text-gray-500">Qty: {item.qty}</p>
                      </div>
                      <span className="text-amber-400 font-bold text-sm">{item.price}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800 space-y-1.5 text-sm">
                  <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>₹5,000</span></div>
                  <div className="flex justify-between text-gray-500"><span>GST (18%)</span><span>₹900</span></div>
                  <div className="flex justify-between font-black text-base mt-2 pt-2 border-t border-gray-700">
                    <span className="text-gray-100">Total</span>
                    <span className="text-amber-400">₹5,900</span>
                  </div>
                </div>
                <button className="w-full mt-4 py-2.5 bg-amber-500 text-gray-950 font-bold rounded-lg text-sm">
                  ✅ Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════
          FEATURES GRID
      ══════════════════════════════════════ */}
      <section id="features" className="py-24 px-4 bg-gray-900/30">
        <Section>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <p className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-3">Features</p>
              <h2 className="text-4xl font-black text-gray-100">
                Everything in <span className="shimmer-text">One Dashboard</span>
              </h2>
              <div className="w-16 h-0.5 bg-amber-500 mx-auto mt-4" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((f, i) => (
                <div
                  key={i}
                  className="glow-card group bg-gray-900 border border-gray-800 hover:border-amber-700/50 rounded-2xl p-6 cursor-default"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform duration-300">
                    {f.icon}
                  </div>
                  <h3 className="text-lg font-bold text-gray-100 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Section>
      </section>

      {/* ══════════════════════════════════════
          CATEGORIES SECTION
      ══════════════════════════════════════ */}
      <Section>
        <div className="max-w-6xl mx-auto px-4 py-24">
          <div className="text-center mb-16">
            <p className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-3">Product Categories</p>
            <h2 className="text-4xl font-black text-gray-100">
              Manage <span className="shimmer-text">Every Spirit</span>
            </h2>
            <div className="w-16 h-0.5 bg-amber-500 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATEGORIES.map((cat, i) => (
              <div
                key={i}
                className={`group relative bg-gradient-to-br ${cat.color} border ${cat.border} rounded-2xl p-6 text-center cursor-default hover:scale-105 transition-all duration-300 overflow-hidden`}
              >
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-all duration-300 rounded-2xl" />
                <div className="text-4xl mb-3 group-hover:scale-125 transition-transform duration-300">
                  {cat.icon}
                </div>
                <p className="text-gray-200 font-bold text-sm">{cat.name}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════ */}
      <Section>
        <div className="py-24 px-4 bg-gray-900/40">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <p className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-3">Workflow</p>
              <h2 className="text-4xl font-black text-gray-100">
                How It <span className="shimmer-text">Works</span>
              </h2>
              <div className="w-16 h-0.5 bg-amber-500 mx-auto mt-4" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: '01', icon: '🔐', title: 'Login', desc: 'Securely sign in with your role — Admin or Staff.' },
                { step: '02', icon: '📦', title: 'Add Products', desc: 'Admin builds the inventory with barcodes, prices & stock.' },
                { step: '03', icon: '🧾', title: 'Bill Customers', desc: 'Scan or search products, build cart, and checkout instantly.' },
                { step: '04', icon: '📊', title: 'Track Profits', desc: 'View daily reports, profit margins, and top-selling items.' },
              ].map((s, i) => (
                <div key={i} className="relative text-center group">
                  {/* Connector line */}
                  {i < 3 && (
                    <div className="hidden lg:block absolute top-8 left-[60%] w-[80%] h-px bg-gradient-to-r from-amber-600/50 to-transparent z-0" />
                  )}
                  <div className="relative z-10">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-800 border border-gray-700 group-hover:border-amber-600/50 text-3xl mb-4 transition-all duration-300 group-hover:scale-110 group-hover:bg-gray-700">
                      {s.icon}
                    </div>
                    <div className="text-xs text-amber-500 font-bold tracking-widest mb-1">{s.step}</div>
                    <h3 className="text-gray-100 font-bold mb-2">{s.title}</h3>
                    <p className="text-gray-500 text-sm">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════
          CTA SECTION
      ══════════════════════════════════════ */}
      <Section>
        <div className="relative py-28 px-4 overflow-hidden">
          {/* Background glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-amber-600/10 rounded-full blur-3xl" />
          </div>

          <div className="relative max-w-2xl mx-auto text-center">
            <div className="text-6xl mb-6 bounce-icon">🍷</div>
            <h2 className="text-4xl sm:text-5xl font-black text-gray-100 mb-4">
              Ready to <span className="shimmer-text">Manage Smarter?</span>
            </h2>
            <p className="text-gray-400 text-lg mb-10 leading-relaxed">
              Join hundreds of liquor shop owners who trust our system for daily billing, inventory, and profit tracking.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate('/login')}
                className="group px-10 py-4 bg-amber-500 hover:bg-amber-400 text-gray-950 font-black text-lg rounded-xl shadow-2xl shadow-amber-500/30 hover:shadow-amber-400/50 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-3"
              >
                🚀 Launch the App
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </button>
            </div>
            <p className="text-xs text-gray-700 mt-6">
              Demo: admin@shop.com / admin123 &nbsp;·&nbsp; staff@shop.com / staff123
            </p>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════
          FOOTER
      ══════════════════════════════════════ */}
      <footer className="border-t border-gray-800 py-8 px-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-7 h-7 bg-amber-500 rounded-lg flex items-center justify-center text-sm">🍷</div>
          <span className="text-amber-400 font-bold">THE LIQUOR SHOP</span>
        </div>
        <p className="text-gray-600 text-xs">
          Management System v1.0 &nbsp;·&nbsp; Built with React, Node.js & MongoDB
        </p>
        <p className="text-gray-700 text-xs mt-1">
          ⚠️ Government Warning: Alcohol consumption is injurious to health.
        </p>
      </footer>

    </div>
  );
}
