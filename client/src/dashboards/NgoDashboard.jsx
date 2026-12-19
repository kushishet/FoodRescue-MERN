import { useEffect, useState, useCallback } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  LayoutDashboard,
  MapPin,
  Search,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import DonationCard from '../components/DonationCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState, { LoadingSpinner } from '../components/EmptyState';
import LeafletMap from '../components/LeafletMap';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const CATEGORIES = [
  'All',
  'Cooked Meals',
  'Bakery & Bread',
  'Fruits & Vegetables',
  'Dairy & Beverages',
  'Packaged Food',
  'Grains & Staples',
  'Other',
];

export default function NgoDashboard() {
  const { user, refreshUser } = useAuth();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState('browse');
  const [stats, setStats] = useState({});
  const [donations, setDonations] = useState([]);
  const [expiredDonations, setExpiredDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [ngoProfile, setNgoProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMap, setShowMap] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    foodType: 'All',
    minQuantity: '',
    maxHoursToExpiry: '',
    sortBy: 'nearest',
  });

  const [requestModal, setRequestModal] = useState({ open: false, donation: null, message: '', servings: '' });
  const [submitting, setSubmitting] = useState(false);

  const [profileForm, setProfileForm] = useState({
    organizationName: user?.organizationName || '',
    registrationNumber: '',
    organizationType: 'NGO',
    description: '',
    capacityMealsPerDay: 100,
    address: user?.address || '',
    lat: user?.location?.lat ?? 12.9716,
    lng: user?.location?.lng ?? 77.5946,
    contactPerson: user?.name || '',
    contactPhone: user?.phone || '',
  });

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.category !== 'All') params.append('category', filters.category);
      if (filters.foodType !== 'All') params.append('foodType', filters.foodType);
      if (filters.minQuantity) params.append('minQuantity', filters.minQuantity);
      if (filters.maxHoursToExpiry) params.append('maxHoursToExpiry', filters.maxHoursToExpiry);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);

      const [statsRes, donRes, expRes, reqRes, profRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get(`/donations?${params.toString()}`),
        api.get('/donations?onlyExpired=true'),
        api.get('/requests/ngo'),
        api.get('/ngos/profile'),
      ]);

      setStats(statsRes.data.stats || {});
      setDonations(donRes.data.donations || []);
      setExpiredDonations(expRes.data.donations || []);
      setMyRequests(reqRes.data.requests || []);
      const prof = profRes.data.ngo;
      setNgoProfile(prof);
      if (prof) {
        setProfileForm({
          organizationName: prof.organizationName || '',
          registrationNumber: prof.registrationNumber || '',
          organizationType: prof.organizationType || 'NGO',
          description: prof.description || '',
          capacityMealsPerDay: prof.capacityMealsPerDay || 100,
          address: prof.address || '',
          lat: prof.location?.lat ?? 12.9716,
          lng: prof.location?.lng ?? 77.5946,
          contactPerson: prof.contactPerson || '',
          contactPhone: prof.contactPhone || '',
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load NGO workspace');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData();
    socket.on('donation:new', refresh);
    socket.on('request:accepted', refresh);
    socket.on('request:rejected', refresh);
    socket.on('delivery:updated', refresh);
    return () => {
      socket.off('donation:new', refresh);
      socket.off('request:accepted', refresh);
      socket.off('request:rejected', refresh);
      socket.off('delivery:updated', refresh);
    };
  }, [socket, loadData]);

  const isVerified = ngoProfile?.verificationStatus === 'verified';

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!requestModal.donation) return;
    setSubmitting(true);
    try {
      await api.post('/requests', {
        donationId: requestModal.donation._id,
        message: requestModal.message,
        requestedServings: Number(requestModal.servings) || requestModal.donation.quantity,
      });
      toast.success('Food request sent to donor!');
      setRequestModal({ open: false, donation: null, message: '', servings: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (id) => {
    try {
      await api.patch(`/requests/${id}/cancel`);
      toast.success('Request withdrawn');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel request');
    }
  };

  const handleConfirmCompleted = async (donationId) => {
    try {
      await api.patch(`/donations/${donationId}/complete`);
      toast.success('Delivery confirmed & donation marked Completed!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm receipt');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/ngos/profile', profileForm);
      toast.success('Verification profile submitted for Admin review');
      await refreshUser();
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit verification profile');
    } finally {
      setSubmitting(false);
    }
  };

  const activeAccepted = myRequests.filter(
    (r) => r.status === 'Accepted' && r.donation && r.donation.status !== 'Completed'
  );
  const completedHistory = myRequests.filter((r) => r.donation?.status === 'Completed');

  const navItems = [
    { id: 'browse', label: 'Available Food', icon: LayoutDashboard },
    { id: 'requests', label: 'My Requests & Tracking', icon: ClipboardList, badge: activeAccepted.length },
    { id: 'history', label: 'Donation History', icon: History },
    { id: 'verification', label: 'NGO Verification', icon: ShieldCheck },
  ];

  const mapMarkers = donations
    .filter((d) => d.location?.lat != null && d.location?.lng != null)
    .map((d) => ({
      lat: d.location.lat,
      lng: d.location.lng,
      title: d.foodName,
      subtitle: `${d.quantity} ${d.quantityUnit} · ${d.distanceKm ?? '?'} km`,
    }));

  return (
    <DashboardLayout
      title={ngoProfile?.organizationName || user?.organizationName || 'NGO & Shelter Dashboard'}
      subtitle="Discover nearby surplus food, track pickups, and manage verification"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* Verification Status Banner */}
      {!loading && (
        <div
          className={`mb-6 rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isVerified
              ? 'border-emerald-200 bg-[#DCFCE7]/60 text-[#14532D]'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-3">
            {isVerified ? (
              <ShieldCheck className="h-5 w-5 text-[#16A34A] shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            )}
            <div className="text-sm">
              {isVerified ? (
                <p>
                  <span className="font-bold">Verified NGO</span> — Your organization is approved to request and
                  reserve surplus donations.
                </p>
              ) : ngoProfile ? (
                <p>
                  Verification Status: <span className="font-bold uppercase">{ngoProfile.verificationStatus}</span>
                  {ngoProfile.rejectionReason ? ` — ${ngoProfile.rejectionReason}` : ' — Awaiting admin approval before requesting food.'}
                </p>
              ) : (
                <p className="font-semibold">
                  Complete your NGO verification profile so administrators can approve your shelter.
                </p>
              )}
            </div>
          </div>
          {!isVerified && (
            <button
              type="button"
              onClick={() => setActiveTab('verification')}
              className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              {ngoProfile ? 'View / Update Profile' : 'Submit Verification'}
            </button>
          )}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading NGO portal..." />
      ) : (
        <>
          {/* KPI Row */}
          <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Available Nearby Food" value={stats.availableNearbyFood} icon={Utensils} />
            <StatCard title="Pending Requests" value={stats.pendingRequests} icon={Clock} />
            <StatCard title="Accepted In Progress" value={stats.acceptedDonations} icon={ClipboardList} />
            <StatCard title="Completed Donations" value={stats.completedDonations} icon={CheckCircle2} />
          </div>

          {activeTab === 'browse' && (
            <div className="space-y-6">
              {/* Filter Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <div className="relative lg:col-span-2">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={filters.search}
                      onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                      placeholder="Search food or location..."
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <select
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c === 'All' ? 'All Categories' : c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filters.foodType}
                    onChange={(e) => setFilters({ ...filters, foodType: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                  >
                    <option value="All">All Types</option>
                    <option value="Veg">Veg</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Non-Veg">Non-Veg</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                  <select
                    value={filters.maxHoursToExpiry}
                    onChange={(e) => setFilters({ ...filters, maxHoursToExpiry: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                  >
                    <option value="">Any Expiry</option>
                    <option value="3">Expiring within 3h</option>
                    <option value="6">Expiring within 6h</option>
                    <option value="24">Expiring within 24h</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowMap((m) => !m)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      showMap
                        ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                    {showMap ? 'Hide Map' : 'Nearby Map'}
                  </button>
                </div>
              </div>

              {showMap && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <LeafletMap mode="overview" markers={mapMarkers} height="320px" />
                </div>
              )}

              {donations.length === 0 ? (
                <EmptyState
                  icon={Utensils}
                  title="No matching donations available"
                  description="Try clearing some filters or check back when nearby restaurants publish new food."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {donations.map((d) => {
                    const alreadyRequested = myRequests.some(
                      (r) => r.donation?._id === d._id && r.status === 'Pending'
                    );
                    return (
                      <DonationCard
                        key={d._id}
                        donation={d}
                        actions={
                          <button
                            type="button"
                            disabled={!isVerified || alreadyRequested}
                            onClick={() =>
                              setRequestModal({
                                open: true,
                                donation: d,
                                message: '',
                                servings: String(d.quantity),
                              })
                            }
                            className={`w-full rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                              alreadyRequested
                                ? 'bg-amber-50 text-amber-700 border border-amber-200 cursor-default'
                                : !isVerified
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-[#16A34A] text-white hover:bg-[#14532D]'
                            }`}
                          >
                            {alreadyRequested
                              ? 'Request Pending'
                              : !isVerified
                              ? 'Verification Required to Request'
                              : 'Request Donation'}
                          </button>
                        }
                      />
                    );
                  })}
                </div>
              )}

              {expiredDonations.length > 0 && (
                <div className="pt-8 border-t border-slate-200">
                  <h3 className="text-base font-extrabold text-slate-700 mb-4">
                    Expired Donations ({expiredDonations.length}) — Unavailable
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {expiredDonations.map((d) => (
                      <DonationCard key={d._id} donation={d} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">My Requests & Active Deliveries</h2>
              {myRequests.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No requests made yet"
                  description="Browse available nearby donations and submit a request."
                />
              ) : (
                <div className="space-y-4">
                  {myRequests.map((req) => (
                    <div
                      key={req._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={req.status} />
                            {req.donation && <StatusBadge status={req.donation.status} />}
                            <span className="text-xs text-slate-400">{req.donation?.donationCode}</span>
                          </div>
                          <h3 className="mt-1.5 text-base font-bold text-[#1E293B]">{req.donation?.foodName}</h3>
                          <p className="text-xs text-slate-500">
                            Donor: {req.donation?.donor?.organizationName || req.donation?.donor?.name} ·{' '}
                            {req.donation?.pickupAddress}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {req.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => handleCancelRequest(req._id)}
                              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                            >
                              Withdraw Request
                            </button>
                          )}
                          {req.donation?.status === 'Delivered' && (
                            <button
                              type="button"
                              onClick={() => handleConfirmCompleted(req.donation._id)}
                              className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
                            >
                              Confirm Food Received
                            </button>
                          )}
                        </div>
                      </div>

                      {req.delivery && (
                        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                          <span>
                            Delivery Status: <strong className="text-[#14532D]">{req.delivery.status}</strong>
                          </span>
                          <span>
                            Volunteer:{' '}
                            <strong>
                              {req.delivery.volunteer
                                ? `${req.delivery.volunteer.name} (${req.delivery.volunteer.phone || req.delivery.volunteer.vehicleType})`
                                : 'Awaiting volunteer driver'}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">Completed Donation History</h2>
              {completedHistory.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No completed donations yet"
                  description="Once deliveries arrive and are confirmed, they will appear in your impact history."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {completedHistory.map((r) => (
                    <DonationCard key={r._id} donation={r.donation} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'verification' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs max-w-3xl">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1E293B]">NGO Verification Profile</h2>
                {ngoProfile && <StatusBadge status={ngoProfile.verificationStatus} />}
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Verified NGOs receive real-time food alerts and can reserve donations.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name *</label>
                    <input
                      type="text"
                      required
                      value={profileForm.organizationName}
                      onChange={(e) => setProfileForm({ ...profileForm, organizationName: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number *</label>
                    <input
                      type="text"
                      required
                      value={profileForm.registrationNumber}
                      onChange={(e) => setProfileForm({ ...profileForm, registrationNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Type</label>
                    <select
                      value={profileForm.organizationType}
                      onChange={(e) => setProfileForm({ ...profileForm, organizationType: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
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
                      value={profileForm.capacityMealsPerDay}
                      onChange={(e) => setProfileForm({ ...profileForm, capacityMealsPerDay: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={profileForm.contactPerson}
                      onChange={(e) => setProfileForm({ ...profileForm, contactPerson: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={profileForm.contactPhone}
                      onChange={(e) => setProfileForm({ ...profileForm, contactPhone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Drop-off Address *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    placeholder="80 Feet Road, Koramangala 4th Block, Bengaluru, Karnataka 560034"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      value={profileForm.lat}
                      onChange={(e) => setProfileForm({ ...profileForm, lat: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      value={profileForm.lng}
                      onChange={(e) => setProfileForm({ ...profileForm, lng: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">About Organization</label>
                  <textarea
                    rows={3}
                    value={profileForm.description}
                    onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-1.5">
                    Click map to set NGO coordinates ({profileForm.lat}, {profileForm.lng})
                  </p>
                  <LeafletMap
                    mode="picker"
                    pickedLocation={{ lat: Number(profileForm.lat), lng: Number(profileForm.lng) }}
                    onPickLocation={({ lat, lng }) => setProfileForm((f) => ({ ...f, lat, lng }))}
                    height="240px"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#16A34A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#14532D] transition"
                >
                  {submitting ? 'Submitting...' : 'Save & Submit for Verification'}
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {/* Request Modal */}
      {requestModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-extrabold text-[#1E293B]">
              Request "{requestModal.donation?.foodName}"
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Available: {requestModal.donation?.quantity} {requestModal.donation?.quantityUnit}
            </p>
            <form onSubmit={handleRequestSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Requested Servings</label>
                <input
                  type="number"
                  min="1"
                  max={requestModal.donation?.quantity}
                  value={requestModal.servings}
                  onChange={(e) => setRequestModal({ ...requestModal, servings: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Note for Donor</label>
                <textarea
                  rows={3}
                  value={requestModal.message}
                  onChange={(e) => setRequestModal({ ...requestModal, message: e.target.value })}
                  placeholder="Share shelter capacity, pickup readiness, or meal program details..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRequestModal({ open: false, donation: null, message: '', servings: '' })}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-bold text-white hover:bg-[#14532D]"
                >
                  {submitting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
