import { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  MapPin,
  Navigation,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState, { LoadingSpinner } from '../components/EmptyState';
import LeafletMap from '../components/LeafletMap';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const NEXT_STATUS = {
  Assigned: { next: 'Picked Up', label: 'Mark Picked Up' },
  'Picked Up': { next: 'In Transit', label: 'Mark In Transit' },
  'In Transit': { next: 'Delivered', label: 'Mark Delivered' },
};

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState('available');
  const [stats, setStats] = useState({});
  const [available, setAvailable] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [selectedRouteDelivery, setSelectedRouteDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, availRes, myRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/deliveries/available'),
        api.get('/deliveries/my'),
      ]);

      setStats(statsRes.data.stats || {});
      setAvailable(availRes.data.deliveries || []);
      const mine = myRes.data.deliveries || [];
      setMyDeliveries(mine);

      const firstActive = mine.find((d) => d.status !== 'Delivered');
      setSelectedRouteDelivery((prev) => {
        if (prev) {
          const updated = mine.find((d) => d._id === prev._id);
          if (updated) return updated;
        }
        return firstActive || availRes.data.deliveries?.[0] || null;
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load volunteer workspace');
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
    socket.on('delivery:available', refresh);
    socket.on('delivery:assigned', refresh);
    socket.on('delivery:refresh', refresh);
    return () => {
      socket.off('delivery:available', refresh);
      socket.off('delivery:assigned', refresh);
      socket.off('delivery:refresh', refresh);
    };
  }, [socket, loadData]);

  const handleAcceptAssignment = async (id) => {
    setBusyId(id);
    try {
      await api.patch(`/deliveries/${id}/accept`);
      toast.success('Assignment accepted! Route directions loaded.');
      setActiveTab('active');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept assignment');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      await api.patch(`/deliveries/${id}/status`, { status: nextStatus });
      toast.success(`Delivery updated to '${nextStatus}'`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setBusyId(null);
    }
  };

  const activeDeliveries = myDeliveries.filter((d) => d.status !== 'Delivered');
  const completedHistory = myDeliveries.filter((d) => d.status === 'Delivered');

  const navItems = [
    { id: 'available', label: 'Available Pickups', icon: ClipboardList, badge: available.length },
    { id: 'active', label: 'Active Deliveries', icon: Truck, badge: activeDeliveries.length },
    { id: 'history', label: 'Delivery History', icon: History },
  ];

  const renderDeliveryCard = (del, isAvailableCard = false) => {
    const nextAction = NEXT_STATUS[del.status];
    const hasCoords =
      del.pickupLocation?.lat != null &&
      del.pickupLocation?.lng != null &&
      del.dropoffLocation?.lat != null &&
      del.dropoffLocation?.lng != null;

    return (
      <div key={del._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={del.status} />
              <span className="text-xs font-semibold text-slate-400">{del.donation?.donationCode}</span>
              {del.distanceKm != null && (
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#14532D]">
                  ~{del.distanceKm} km
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-base font-extrabold text-[#1E293B]">{del.donation?.foodName}</h3>
            <p className="text-xs text-slate-500">
              {del.donation?.quantity} {del.donation?.quantityUnit} · {del.donation?.foodType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasCoords && (
              <button
                type="button"
                onClick={() => setSelectedRouteDelivery(del)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Navigation className="h-3.5 w-3.5 text-[#16A34A]" />
                View Route
              </button>
            )}

            {isAvailableCard ? (
              <button
                type="button"
                disabled={busyId === del._id}
                onClick={() => handleAcceptAssignment(del._id)}
                className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D] transition disabled:opacity-60"
              >
                {busyId === del._id ? 'Accepting...' : 'Accept Assignment'}
              </button>
            ) : (
              nextAction && (
                <button
                  type="button"
                  disabled={busyId === del._id}
                  onClick={() => handleAdvanceStatus(del._id, nextAction.next)}
                  className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D] transition disabled:opacity-60"
                >
                  {busyId === del._id ? 'Updating...' : nextAction.label}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
            <p className="font-bold text-[#14532D] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
              Pickup (Donor)
            </p>
            <p className="mt-1 font-semibold text-[#1E293B]">{del.donor?.organizationName || del.donor?.name}</p>
            <p className="text-slate-600">{del.pickupAddress}</p>
            {del.donor?.phone && <p className="mt-1 text-slate-500">Phone: {del.donor.phone}</p>}
          </div>

          <div className="rounded-xl bg-[#DCFCE7]/30 p-3.5 border border-emerald-100">
            <p className="font-bold text-[#14532D] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
              Drop-off (NGO / Shelter)
            </p>
            <p className="mt-1 font-semibold text-[#1E293B]">{del.ngo?.organizationName || del.ngo?.name}</p>
            <p className="text-slate-600">{del.dropoffAddress}</p>
            {del.ngo?.phone && <p className="mt-1 text-slate-500">Phone: {del.ngo.phone}</p>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title={`Volunteer Portal · ${user?.name || ''}`}
      subtitle={`Vehicle: ${user?.vehicleType || 'Standard'} · Live OSRM Delivery Routing`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading volunteer assignments..." />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Assigned Deliveries" value={stats.assignedDeliveries} icon={ClipboardList} />
            <StatCard title="Pending Pickups" value={stats.pendingPickups} icon={Clock} />
            <StatCard title="In-Progress Deliveries" value={stats.inProgressDeliveries} icon={Truck} />
            <StatCard title="Completed Deliveries" value={stats.completedDeliveries} icon={CheckCircle2} />
          </div>

          {/* Live OSRM Route Map Panel */}
          {selectedRouteDelivery &&
            selectedRouteDelivery.pickupLocation?.lat != null &&
            selectedRouteDelivery.dropoffLocation?.lat != null && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1E293B]">
                      Route Directions: {selectedRouteDelivery.donation?.foodName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      A: {selectedRouteDelivery.pickupAddress} → B: {selectedRouteDelivery.dropoffAddress}
                    </p>
                  </div>
                  <StatusBadge status={selectedRouteDelivery.status} />
                </div>
                <LeafletMap
                  mode="route"
                  pickup={{
                    lat: selectedRouteDelivery.pickupLocation.lat,
                    lng: selectedRouteDelivery.pickupLocation.lng,
                    label: selectedRouteDelivery.donor?.organizationName || selectedRouteDelivery.pickupAddress,
                  }}
                  dropoff={{
                    lat: selectedRouteDelivery.dropoffLocation.lat,
                    lng: selectedRouteDelivery.dropoffLocation.lng,
                    label: selectedRouteDelivery.ngo?.organizationName || selectedRouteDelivery.dropoffAddress,
                  }}
                  height="300px"
                />
              </div>
            )}

          {activeTab === 'available' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">
                Available Delivery Assignments ({available.length})
              </h2>
              {available.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  title="No open pickups right now"
                  description="You'll receive a real-time notification as soon as a restaurant accepts an NGO request."
                />
              ) : (
                <div className="space-y-4">{available.map((del) => renderDeliveryCard(del, true))}</div>
              )}
            </div>
          )}

          {activeTab === 'active' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">
                My Active Deliveries ({activeDeliveries.length})
              </h2>
              {activeDeliveries.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No active deliveries"
                  description="Claim an assignment from 'Available Pickups' to begin."
                />
              ) : (
                <div className="space-y-4">{activeDeliveries.map((del) => renderDeliveryCard(del, false))}</div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">
                Completed Delivery History ({completedHistory.length})
              </h2>
              {completedHistory.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No completed deliveries yet"
                  description="Completed deliveries will be logged here."
                />
              ) : (
                <div className="space-y-4">{completedHistory.map((del) => renderDeliveryCard(del, false))}</div>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
