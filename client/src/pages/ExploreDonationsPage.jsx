import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationCard from '../components/DonationCard';
import EmptyState, { LoadingSpinner } from '../components/EmptyState';
import LeafletMap from '../components/LeafletMap';
import { useAuth } from '../context/AuthContext';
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

export default function ExploreDonationsPage() {
  const { user, isAuthenticated } = useAuth();
  const [donations, setDonations] = useState([]);
  const [expiredDonations, setExpiredDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [showExpiredSection, setShowExpiredSection] = useState(false);
  const [requestingId, setRequestingId] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    foodType: 'All',
    minQuantity: '',
    sortBy: 'nearest',
  });

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.category !== 'All') params.append('category', filters.category);
      if (filters.foodType !== 'All') params.append('foodType', filters.foodType);
      if (filters.minQuantity) params.append('minQuantity', filters.minQuantity);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);

      const [activeRes, expiredRes] = await Promise.all([
        api.get(`/donations?${params.toString()}`),
        api.get('/donations?onlyExpired=true'),
      ]);

      setDonations(activeRes.data.donations || []);
      setExpiredDonations(expiredRes.data.donations || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load donations');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const handleRequestDonation = async (donationId) => {
    setRequestingId(donationId);
    try {
      await api.post('/requests', {
        donationId,
        message: 'We would like to collect this surplus donation for our community meal program.',
      });
      toast.success('Donation request submitted!');
      loadDonations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to request donation');
    } finally {
      setRequestingId(null);
    }
  };

  const mapMarkers = donations
    .filter((d) => d.location?.lat != null && d.location?.lng != null)
    .map((d) => ({
      lat: d.location.lat,
      lng: d.location.lng,
      title: d.foodName,
      subtitle: `${d.quantity} ${d.quantityUnit} · ${d.pickupAddress}`,
    }));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1E293B]">Explore Surplus Food</h1>
            <p className="mt-1 text-sm text-slate-600">
              Live listings with automatic expiry countdowns and distance matching.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowMap((m) => !m)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                showMap
                  ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MapPin className="h-4 w-4" />
              {showMap ? 'Hide Map' : 'Map View'}
            </button>
            <button
              type="button"
              onClick={() => setShowExpiredSection((s) => !s)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              {showExpiredSection ? 'Hide Expired' : `Expired (${expiredDonations.length})`}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search food, address, or code..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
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
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
            >
              <option value="All">All Food Types</option>
              <option value="Veg">Veg</option>
              <option value="Vegan">Vegan</option>
              <option value="Non-Veg">Non-Veg</option>
              <option value="Mixed">Mixed</option>
            </select>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={filters.sortBy}
                onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
              >
                <option value="nearest">Sort: Nearest First</option>
                <option value="expiry">Sort: Expiring Soonest</option>
                <option value="quantity">Sort: Highest Quantity</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>
        </div>

        {showMap && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="text-sm font-bold text-[#1E293B] mb-3">
              Nearby Available Donations Map ({mapMarkers.length} pinned)
            </h2>
            <LeafletMap mode="overview" markers={mapMarkers} height="360px" />
          </div>
        )}

        {/* Active Donations */}
        <section className="mt-8">
          {loading ? (
            <LoadingSpinner label="Searching available donations..." />
          ) : donations.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No matching active donations"
              description="Try adjusting your search or category filters, or check back soon as restaurants publish surplus food throughout the day."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donations.map((d) => (
                <DonationCard
                  key={d._id}
                  donation={d}
                  actions={
                    user?.role === 'ngo' ? (
                      <button
                        type="button"
                        disabled={requestingId === d._id}
                        onClick={() => handleRequestDonation(d._id)}
                        className="w-full rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#14532D] transition disabled:opacity-60"
                      >
                        {requestingId === d._id ? 'Sending Request...' : 'Request Food Donation'}
                      </button>
                    ) : !isAuthenticated ? (
                      <Link
                        to="/login"
                        className="w-full text-center rounded-xl bg-[#DCFCE7] px-4 py-2.5 text-xs font-bold text-[#14532D] hover:bg-[#16A34A] hover:text-white transition"
                      >
                        Sign in as Verified NGO to Request
                      </Link>
                    ) : null
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Expired Donations Shown Separately */}
        {showExpiredSection && (
          <section className="mt-12 pt-8 border-t border-slate-200">
            <h2 className="text-xl font-extrabold text-[#1E293B]">Expired Donations (Archived)</h2>
            <p className="mt-1 text-xs text-slate-500">
              Automatically locked past expiry time and unavailable for NGO requests.
            </p>
            {expiredDonations.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No expired donations recorded.</p>
            ) : (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {expiredDonations.map((d) => (
                  <DonationCard key={d._id} donation={d} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
