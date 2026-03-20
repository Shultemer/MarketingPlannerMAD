import { useState } from 'react';
import { useRouter } from 'next/router';
import api from '../lib/api';
import Logo from '../components/Logo';
import toast from 'react-hot-toast';

export default function Login() {
  const router = useRouter();
  // FIX: No default credentials hardcoded — was a security issue in v3
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    if (!form.email || !form.password) { toast.error('Completa todos los campos'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      toast.success(`¡Bienvenido, ${data.user.name}!`);
      router.push('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Email o contraseña incorrectos');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{background:'linear-gradient(135deg,#1a5c2a 0%,#0f3d1a 60%,#0a2e13 100%)'}}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-green-50 rounded-2xl p-4"><Logo size={56}/></div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Marketing Planner</h1>
          <p className="text-green-700 font-bold text-lg">AniscaTech</p>
          <p className="text-gray-400 text-sm mt-1">Sistema de campañas de marketing</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="tu@empresa.com" required autoFocus/>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Contraseña</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="••••••••" required/>
          </div>
          <button type="submit" disabled={loading}
            className="w-full text-white font-semibold py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
            style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
        <p className="text-center text-xs text-gray-400 mt-6">v4.0 · Powered by Supabase + Vercel</p>
      </div>
    </div>
  );
}
