import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, HeartHandshake, Leaf, Truck, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathByRole } from '../components/ProtectedRoute';

const ROLE_OPTIONS = [
  { id: 'restaurant', label: 'Restaurant / Donor', desc: 'Publish surplus meals', icon: Building2 },
  { id: 'ngo', label: 'NGO / Shelter', desc: 'Request verified food', icon: HeartHandshake },
  { id: 'volunteer', label: 'Volunteer Driver', desc: 'Deliver food pickups', icon: Truck },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: 'restaurant',
    name: '',
    email: '',
    password: '',
    phone: '',
    organizationName: '',
    address: '',
    lat: '12.9716',
    lng: '77.5946',
    vehicleType: 'Car',
    registrationNumber: '',
    organizationType: 'NGO',
    capacityMealsPerDay: '100',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (form.role === 'ngo' && (!form.organizationName || !form.registrationNumber || !form.address)) {
      setError('NGO registration requires Organization Name, Registration Number, and Address.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(form);
      toast.success('Account created successfully!');
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-xs">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-[#14532D]">FoodRescue</span>
        </Link>

        <div className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-extrabold text-[#1E293B] text-center">Join FoodRescue</h1>
          <p className="mt-1.5 text-sm text-slate-500 text-center">
            Select your role to start rescuing surplus food or receiving verified donations
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Role Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ROLE_OPTIONS.map((r) => {
                const Icon = r.icon;
                const selected = form.role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setForm({ ...form, role: r.id })}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-[#16A34A] bg-[#DCFCE7]/50 ring-2 ring-[#16A34A]/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${selected ? 'text-[#16A34A]' : 'text-slate-400'}`} />
                    <p className="mt-2 text-sm font-bold text-[#1E293B]">{r.label}</p>
                    <p className="text-xs text-slate-500">{r.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jane Doe"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jane@example.org"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98450 11223"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
            </div>

            {form.role !== 'volunteer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {form.role === 'restaurant' ? 'Restaurant / Hotel Name *' : 'NGO / Shelter Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.organizationName}
                    onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                    placeholder={form.role === 'restaurant' ? 'Green Olive Bistro' : 'Hope Community Shelter'}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address *</label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {form.role === 'ngo' && (
              <div className="rounded-2xl border border-emerald-200 bg-[#DCFCE7]/30 p-4 space-y-4">
                <p className="text-xs font-bold text-[#14532D]">
                  NGO Verification Details (Submitted to Admin for approval)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Registration No. *</label>
                    <input
                      type="text"
                      required
                      value={form.registrationNumber}
                      onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                      placeholder="NGO-2026-101"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                    <select
                      value={form.organizationType}
                      onChange={(e) => setForm({ ...form, organizationType: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    >
                      <option value="NGO">NGO</option>
                      <option value="Shelter">Shelter</option>
                      <option value="Community Kitchen">Community Kitchen</option>
                      <option value="Orphanage">Orphanage</option>
                      <option value="Old Age Home">Old Age Home</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Meal Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={form.capacityMealsPerDay}
                      onChange={(e) => setForm({ ...form, capacityMealsPerDay: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {form.role === 'volunteer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  >
                    <option value="Bike">Bike / Scooter</option>
                    <option value="Car">Car / Hatchback</option>
                    <option value="Van">Cargo Van</option>
                    <option value="On Foot">On Foot (Local)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Home Base Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Jayanagar 4th Block, Bengaluru, Karnataka"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude (Editable)</label>
                <input
                  type="number"
                  step="any"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  placeholder="12.9716"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude (Editable)</label>
                <input
                  type="number"
                  step="any"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  placeholder="77.5946"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-bold text-white hover:bg-[#14532D] transition disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#16A34A] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
