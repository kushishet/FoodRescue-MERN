import { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  LayoutDashboard,
  Package,
  PlusCircle,
  Trash2,
  Truck,
  Upload,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import DonationCard from '../components/DonationCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState, { LoadingSpinner } from '../components/EmptyState';
import LeafletMap from '../components/LeafletMap';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const CATEGORIES = [
  'Cooked Meals',
  'Bakery & Bread',
  'Fruits & Vegetables',
  'Dairy & Beverages',
  'Packaged Food',
  'Grains & Staples',
  'Other',
];

const ALLERGEN_OPTIONS = ['None', 'Gluten', 'Dairy', 'Nuts', 'Soy', 'Eggs', 'Shellfish'];

const toLocalInput = (dateObj) => {
  const d = new Date(dateObj);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
};

export default function RestaurantDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingDonation, setEditingDonation] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, item: null });
  const [actionLoading, setActionLoading] = useState(false);

  const buildDefaultForm = () => ({
    foodName: '',
    category: 'Cooked Meals',
    description: '',
    quantity: 20,
    quantityUnit: 'servings',
    foodType: 'Veg',
    preparationTime: toLocalInput(new Date(Date.now() - 30 * 60000)),
    expiryTime: toLocalInput(new Date(Date.now() + 5 * 3600000)),
    pickupAddress: user?.address || '',
    lat: user?.location?.lat ?? 12.9716,
    lng: user?.location?.lng ?? 77.5946,
    allergens: ['None'],
    allergenNotes: '',
    imageFile: null,
    imagePreview: '',
  });

  const [form, setForm] = useState(buildDefaultForm);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, donRes, reqRes, delRes, volRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/donations/my'),
        api.get('/requests/donor'),
        api.get('/deliveries'),
        api.get('/admin/volunteers'),
      ]);
      setStats(statsRes.data.stats || {});
      setDonations(donRes.data.donations || []);
      setRequests(reqRes.data.requests || []);
      setDeliveries(delRes.data.deliveries || []);
      setVolunteers(volRes.data.volunteers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData();
    socket.on('request:new', refresh);
    socket.on('delivery:updated', refresh);
    return () => {
      socket.off('request:new', refresh);
      socket.off('delivery:updated', refresh);
    };
  }, [socket, loadData]);

  const startCreate = () => {
    setEditingDonation(null);
    setForm(buildDefaultForm());
    setActiveTab('create');
  };

  const startEdit = (d) => {
    setEditingDonation(d);
    setForm({
      foodName: d.foodName,
      category: d.category,
      description: d.description,
      quantity: d.quantity,
      quantityUnit: d.quantityUnit,
      foodType: d.foodType,
      preparationTime: toLocalInput(d.preparationTime),
      expiryTime: toLocalInput(d.expiryTime),
      pickupAddress: d.pickupAddress,
      lat: d.location?.lat ?? 12.9716,
      lng: d.location?.lng ?? 77.5946,
      allergens: d.allergens?.length ? d.allergens : ['None'],
      allergenNotes: d.allergenNotes || '',
      imageFile: null,
      imagePreview: d.imageUrl || '',
    });
    setActiveTab('create');
  };

  const toggleAllergen = (item) => {
    if (item === 'None') {
      setForm((f) => ({ ...f, allergens: ['None'] }));
      return;
    }
    setForm((f) => {
      const cleaned = f.allergens.filter((a) => a !== 'None');
      const exists = cleaned.includes(item);
      const next = exists ? cleaned.filter((a) => a !== item) : [...cleaned, item];
      return { ...f, allergens: next.length ? next : ['None'] };
    });
  };

  const handleSaveDonation = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const fd = new FormData();
      fd.append('foodName', form.foodName);
      fd.append('category', form.category);
      fd.append('description', form.description);
      fd.append('quantity', String(form.quantity));
      fd.append('quantityUnit', form.quantityUnit);
      fd.append('foodType', form.foodType);
      fd.append('preparationTime', new Date(form.preparationTime).toISOString());
      fd.append('expiryTime', new Date(form.expiryTime).toISOString());
      fd.append('pickupAddress', form.pickupAddress);
      if (form.lat != null) fd.append('lat', String(form.lat));
      if (form.lng != null) fd.append('lng', String(form.lng));
      fd.append('allergens', JSON.stringify(form.allergens));
      fd.append('allergenNotes', form.allergenNotes);
      if (form.imageFile) {
        fd.append('image', form.imageFile);
      }

      if (editingDonation) {
        await api.put(`/donations/${editingDonation._id}`, fd);
        toast.success('Donation updated successfully');
      } else {
        await api.post('/donations', fd);
        toast.success('Food donation published! Nearby verified NGOs have been notified.');
      }

      setEditingDonation(null);
      setActiveTab('donations');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save donation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestDecision = async (reqId, decision) => {
    setActionLoading(true);
    try {
      if (decision === 'accept') {
        await api.patch(`/requests/${reqId}/accept`);
        toast.success('Request accepted! Donation reserved & volunteers notified.');
      } else {
        await api.patch(`/requests/${reqId}/reject`, { reason: 'Unable to fulfill at this time' });
        toast.success('Request declined');
      }
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    const { type, item } = confirmState;
    if (!item) return;
    setActionLoading(true);
    try {
      if (type === 'delete') {
        await api.delete(`/donations/${item._id}`);
        toast.success('Donation deleted');
      } else if (type === 'cancel') {
        await api.patch(`/donations/${item._id}/cancel`);
        toast.success('Donation cancelled');
      }
      setConfirmState({ open: false, type: null, item: null });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignVolunteer = async (deliveryId, volunteerId) => {
    if (!volunteerId) return;
    try {
      await api.patch(`/deliveries/${deliveryId}/assign`, { volunteerId });
      toast.success('Volunteer assigned to delivery!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not assign volunteer');
    }
  };

  const handleMarkCompleted = async (donationId) => {
    try {
      await api.patch(`/donations/${donationId}/complete`);
      toast.success('Donation marked Completed!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete donation');
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'Pending');

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'create', label: editingDonation ? 'Edit Donation' : 'Add Donation', icon: PlusCircle },
    { id: 'donations', label: 'My Donations', icon: Package },
    { id: 'requests', label: 'NGO Requests', icon: ClipboardList, badge: pendingRequests.length },
    { id: 'deliveries', label: 'Deliveries', icon: Truck },
  ];

  return (
    <DashboardLayout
      title={user?.organizationName || 'Restaurant Dashboard'}
      subtitle="Publish surplus food, manage NGO requests, and track pickups"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading restaurant workspace..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1E293B]">Impact Summary</h2>
                  <p className="text-sm text-slate-500">Live statistics from your food listings</p>
                </div>
                <button
                  type="button"
                  onClick={startCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#14532D] transition"
                >
                  <PlusCircle className="h-4 w-4" />
                  Add Food Donation
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Donations" value={stats.totalDonations} icon={Package} />
                <StatCard title="Available Now" value={stats.availableDonations} icon={Clock} />
                <StatCard title="Pending NGO Requests" value={stats.pendingRequests} icon={ClipboardList} />
                <StatCard
                  title="Completed Donations"
                  value={stats.completedDonations}
                  subtitle={`~${stats.mealsRescued || 0} meals (~₹${((stats.mealsRescued || 0) * 80).toLocaleString('en-IN')})`}
                  icon={CheckCircle2}
                />
              </div>

              {/* Recent Pending Requests */}
              {pendingRequests.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-bold text-[#1E293B]">
                      Action Required: Pending NGO Requests ({pendingRequests.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className="text-xs font-bold text-[#16A34A] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-3">
                    {pendingRequests.slice(0, 3).map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#1E293B]">
                            {req.ngoProfile?.organizationName || req.ngo?.organizationName} requested{' '}
                            <span className="text-[#16A34A]">{req.donation?.foodName}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{req.message || 'Ready for pickup'}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleRequestDecision(req._id, 'accept')}
                            className="rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleRequestDecision(req._id, 'reject')}
                            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Donations */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-extrabold text-[#1E293B]">Recent Donations</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('donations')}
                    className="text-xs font-bold text-[#16A34A] hover:underline"
                  >
                    Manage all ({donations.length})
                  </button>
                </div>
                {donations.length === 0 ? (
                  <EmptyState
                    icon={Package}
                    title="No donations published yet"
                    description="Click 'Add Food Donation' to share surplus food with verified NGOs nearby."
                    action={
                      <button
                        type="button"
                        onClick={startCreate}
                        className="rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white"
                      >
                        Publish First Donation
                      </button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {donations.slice(0, 3).map((d) => (
                      <DonationCard key={d._id} donation={d} showDonor={false} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <h2 className="text-xl font-extrabold text-[#1E293B]">
                {editingDonation ? `Edit Donation (${editingDonation.donationCode})` : 'Publish Surplus Food Donation'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Provide accurate quantity, allergen details, and expiry time so NGOs can safely rescue the food.
              </p>

              <form onSubmit={handleSaveDonation} className="mt-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name *</label>
                    <input
                      type="text"
                      required
                      value={form.foodName}
                      onChange={(e) => setForm({ ...form, foodName: e.target.value })}
                      placeholder="e.g., Herb Roasted Vegetables & Rice Trays"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Food Type *</label>
                      <select
                        value={form.foodType}
                        onChange={(e) => setForm({ ...form, foodType: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      >
                        <option value="Veg">Veg</option>
                        <option value="Vegan">Vegan</option>
                        <option value="Non-Veg">Non-Veg</option>
                        <option value="Mixed">Mixed</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={form.quantity}
                        onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                      <select
                        value={form.quantityUnit}
                        onChange={(e) => setForm({ ...form, quantityUnit: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      >
                        <option value="servings">Servings</option>
                        <option value="kg">Kilograms (kg)</option>
                        <option value="boxes">Boxes</option>
                        <option value="packets">Packets</option>
                        <option value="liters">Liters</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Preparation Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={form.preparationTime}
                        onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={form.expiryTime}
                        onChange={(e) => setForm({ ...form, expiryTime: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Packaging, storage temperature, and pickup instructions..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>

                {/* Allergens */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Allergen Information</label>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGEN_OPTIONS.map((a) => {
                      const active = form.allergens.includes(a);
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => toggleAllergen(a)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                            active
                              ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={form.allergenNotes}
                    onChange={(e) => setForm({ ...form, allergenNotes: e.target.value })}
                    placeholder="Optional allergen notes (e.g., prepared in nut-free kitchen)"
                    className="mt-2.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Food Photo (JPG, PNG, WEBP up to 5MB)
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-semibold text-slate-600 hover:border-[#16A34A] hover:bg-[#DCFCE7]/25 transition">
                    <Upload className="h-4 w-4 text-[#16A34A]" />
                    <span>{form.imageFile ? form.imageFile.name : 'Click to upload food photo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setForm((f) => ({
                            ...f,
                            imageFile: file,
                            imagePreview: URL.createObjectURL(file),
                          }));
                        }
                      }}
                    />
                  </label>
                  {form.imagePreview && (
                    <img
                      src={form.imagePreview}
                      alt="Preview"
                      className="mt-3 h-36 w-56 rounded-xl object-cover border border-slate-200"
                    />
                  )}
                </div>

                {/* Pickup Address & Map Picker */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Address *</label>
                    <input
                      type="text"
                      required
                      value={form.pickupAddress}
                      onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                      placeholder="100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                      <input
                        type="number"
                        step="any"
                        value={form.lat}
                        onChange={(e) => setForm({ ...form, lat: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                      <input
                        type="number"
                        step="any"
                        value={form.lng}
                        onChange={(e) => setForm({ ...form, lng: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-1.5">
                      Click on the map to pin exact pickup coordinates ({form.lat}, {form.lng})
                    </p>
                    <LeafletMap
                      mode="picker"
                      pickedLocation={{ lat: Number(form.lat), lng: Number(form.lng) }}
                      onPickLocation={({ lat, lng }) => setForm((f) => ({ ...f, lat, lng }))}
                      height="250px"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDonation(null);
                      setActiveTab('donations');
                    }}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-xl bg-[#16A34A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#14532D] transition disabled:opacity-60"
                  >
                    {actionLoading ? 'Saving...' : editingDonation ? 'Update Donation' : 'Publish Donation'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'donations' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1E293B]">All My Donations ({donations.length})</h2>
                <button
                  type="button"
                  onClick={startCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
                >
                  <PlusCircle className="h-4 w-4" />
                  New Donation
                </button>
              </div>

              {donations.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No donations yet"
                  description="Publish your first surplus food listing."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {donations.map((d) => {
                    const editable = ['Available', 'Requested'].includes(d.status);
                    const deletable = ['Available', 'Requested', 'Expired', 'Cancelled', 'Rejected'].includes(
                      d.status
                    );
                    return (
                      <DonationCard
                        key={d._id}
                        donation={d}
                        showDonor={false}
                        actions={
                          <>
                            {editable && (
                              <button
                                type="button"
                                onClick={() => startEdit(d)}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            )}
                            {editable && (
                              <button
                                type="button"
                                onClick={() => setConfirmState({ open: true, type: 'cancel', item: d })}
                                className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                            {deletable && (
                              <button
                                type="button"
                                onClick={() => setConfirmState({ open: true, type: 'delete', item: d })}
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            )}
                            {d.status === 'Delivered' && (
                              <button
                                type="button"
                                onClick={() => handleMarkCompleted(d._id)}
                                className="w-full rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
                              >
                                Mark Completed
                              </button>
                            )}
                          </>
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">Incoming NGO Requests ({requests.length})</h2>
              {requests.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No NGO requests yet"
                  description="When verified NGOs request your surplus donations, they will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {requests.map((req) => (
                    <div
                      key={req._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={req.status} />
                          <span className="text-xs font-semibold text-slate-400">
                            {req.donation?.donationCode}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(req.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#1E293B]">
                          {req.ngoProfile?.organizationName || req.ngo?.organizationName || req.ngo?.name}
                        </h3>
                        <p className="text-sm text-slate-600">
                          Requested: <span className="font-semibold">{req.donation?.foodName}</span> (
                          {req.requestedServings || req.donation?.quantity} {req.donation?.quantityUnit})
                        </p>
                        {req.message && <p className="text-xs text-slate-500 italic">"{req.message}"</p>}
                        <p className="text-xs text-slate-500">
                          NGO Address: {req.ngoProfile?.address || req.ngo?.address} · Contact:{' '}
                          {req.ngoProfile?.contactPhone || req.ngo?.phone || req.ngo?.email}
                        </p>
                      </div>

                      {req.status === 'Pending' && (
                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleRequestDecision(req._id, 'accept')}
                            className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D] transition"
                          >
                            Accept & Reserve
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleRequestDecision(req._id, 'reject')}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'deliveries' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">Pickup & Delivery Tracking ({deliveries.length})</h2>
              {deliveries.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  title="No active deliveries"
                  description="Deliveries are created automatically once you accept an NGO request."
                />
              ) : (
                <div className="space-y-4">
                  {deliveries.map((del) => (
                    <div key={del._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={del.status} />
                            <span className="text-xs font-semibold text-slate-400">
                              {del.donation?.donationCode}
                            </span>
                          </div>
                          <h3 className="mt-1 text-base font-bold text-[#1E293B]">{del.donation?.foodName}</h3>
                        </div>

                        {del.status === 'Pending Assignment' && volunteers.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => handleAssignVolunteer(del._id, e.target.value)}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-[#16A34A] focus:outline-none"
                          >
                            <option value="" disabled>
                              Assign Volunteer Manually...
                            </option>
                            {volunteers.map((v) => (
                              <option key={v._id} value={v._id}>
                                {v.name} ({v.vehicleType || 'Driver'})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50 rounded-xl p-3.5">
                        <div>
                          <span className="font-semibold text-slate-400 block">Receiving NGO</span>
                          <span className="font-bold text-[#1E293B]">
                            {del.ngo?.organizationName || del.ngo?.name}
                          </span>
                          <p>{del.dropoffAddress}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-400 block">Volunteer</span>
                          <span className="font-bold text-[#1E293B]">
                            {del.volunteer ? `${del.volunteer.name} (${del.volunteer.vehicleType})` : 'Awaiting claim'}
                          </span>
                          {del.volunteer?.phone && <p>{del.volunteer.phone}</p>}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-400 block">Donation Status</span>
                          <StatusBadge status={del.donation?.status} />
                          {del.donation?.status === 'Delivered' && (
                            <button
                              type="button"
                              onClick={() => handleMarkCompleted(del.donation._id)}
                              className="mt-2 block rounded-lg bg-[#16A34A] px-3 py-1 text-xs font-bold text-white"
                            >
                              Confirm Completed
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'delete' ? 'Delete Donation' : 'Cancel Donation'}
        message={
          confirmState.type === 'delete'
            ? `Permanently delete "${confirmState.item?.foodName}"? Any pending requests will be closed.`
            : `Cancel "${confirmState.item?.foodName}"? It will no longer be visible to NGOs.`
        }
        confirmLabel={confirmState.type === 'delete' ? 'Delete' : 'Cancel Donation'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, type: null, item: null })}
      />
    </DashboardLayout>
  );
}
