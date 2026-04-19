import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { login, register, loading } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff' });

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isRegister) {
      const res = await register(form.name, form.email, form.password, form.role);
      if (res?.success) {
        toast.success('Account created! Please login.');
        setIsRegister(false);
      } else {
        toast.error(res?.message || 'Registration failed');
      }
    } else {
      const res = await login(form.email, form.password);
      if (res?.success) {
        toast.success('Welcome back!');
        navigate('/');
      } else {
        toast.error(res?.message || 'Invalid credentials');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-600/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative animate-bounce-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-amber-500 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4 shadow-2xl shadow-amber-500/30">
            🍷
          </div>
          <h1 className="text-3xl font-black text-amber-400 tracking-tight">THE LIQUOR SHOP</h1>
          <p className="text-gray-500 text-sm mt-1">Management System</p>
        </div>

        {/* Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-xl font-bold text-gray-100 mb-6 text-center">
            {isRegister ? 'Create Account' : 'Sign In'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="label">Full Name</label>
                  <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="John Doe" required />
                </div>
                <div>
                  <label className="label">Role</label>
                  <select className="input" name="role" value={form.role} onChange={handleChange}>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="label">Email Address</label>
              <input className="input" name="email" type="email" value={form.email} onChange={handleChange} placeholder="admin@liquorshop.com" required autoFocus />
            </div>

            <div>
              <label className="label">Password</label>
              <input className="input" name="password" type="password" value={form.password} onChange={handleChange} placeholder="••••••••" required minLength={6} />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2 py-3 text-base">
              {loading ? '⏳ Please wait...' : isRegister ? '🚀 Create Account' : '🔐 Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-sm text-amber-400 hover:text-amber-300 transition-colors"
            >
              {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
            </button>
          </div>

          {/* Demo credentials */}
          {!isRegister && (
            <div className="mt-6 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
              <p className="text-xs text-gray-500 text-center mb-2">Demo Credentials</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setForm({ ...form, email: 'admin@shop.com', password: 'admin123' })}
                  className="flex-1 text-xs py-1.5 rounded bg-amber-900/30 text-amber-400 hover:bg-amber-900/50 transition-colors"
                >
                  Admin
                </button>
                <button
                  onClick={() => setForm({ ...form, email: 'staff@shop.com', password: 'staff123' })}
                  className="flex-1 text-xs py-1.5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
                >
                  Staff
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-600 mt-4">
          Liquor Shop Management System v1.0
        </p>
      </div>
    </div>
  );
}
