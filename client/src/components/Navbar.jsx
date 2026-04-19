import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { to: '/inventory', label: 'Inventory', icon: '📦', adminOnly: true },
  { to: '/billing', label: 'POS Billing', icon: '🧾', adminOnly: false },
  { to: '/bills', label: 'Bills', icon: '🧾', adminOnly: true },
  { to: '/reports', label: 'Reports', icon: '📊', adminOnly: true },
  { to: '/profit', label: 'Profit', icon: '💹', adminOnly: true },
  { to: '/customers', label: 'Customers', icon: '👥', adminOnly: true },
];

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center text-gray-950 font-black text-lg shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
              🍷
            </div>
            <div className="hidden sm:block">
              <p className="text-amber-400 font-bold text-sm leading-none">THE LIQUOR</p>
              <p className="text-gray-400 text-xs">SHOP</p>
            </div>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks
              .filter((l) => !l.adminOnly || isAdmin)
              .map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    location.pathname === link.to
                      ? 'bg-amber-500 text-gray-950'
                      : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
                  }`}
                >
                  <span>{link.icon}</span>
                  {link.label}
                </Link>
              ))}
          </div>

          {/* User info */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold text-gray-200">{user?.name}</p>
              <p className={`text-xs capitalize ${isAdmin ? 'text-amber-400' : 'text-gray-500'}`}>
                {user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-red-900/50 hover:text-red-400 text-gray-400 rounded-lg text-sm transition-all duration-200"
            >
              <span>⎋</span>
              <span className="hidden sm:inline">Logout</span>
            </button>
            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg text-gray-400 hover:bg-gray-800"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-gray-900 border-t border-gray-800 px-4 py-2 animate-slide-in">
          {navLinks
            .filter((l) => !l.adminOnly || isAdmin)
            .map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium mb-1 ${
                  location.pathname === link.to
                    ? 'bg-amber-500 text-gray-950'
                    : 'text-gray-400 hover:bg-gray-800'
                }`}
              >
                {link.icon} {link.label}
              </Link>
            ))}
        </div>
      )}
    </nav>
  );
}
