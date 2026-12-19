import { Clock, MapPin, Package, ShieldAlert, Utensils } from 'lucide-react';
import { useCountdown } from '../hooks/useCountdown';
import { resolveAssetUrl } from '../services/api';
import StatusBadge from './StatusBadge';

const FOOD_TYPE_STYLES = {
  Veg: 'bg-emerald-100 text-emerald-800',
  Vegan: 'bg-lime-100 text-lime-800',
  'Non-Veg': 'bg-orange-100 text-orange-800',
  Mixed: 'bg-amber-100 text-amber-800',
};

const CATEGORY_GRADIENTS = {
  'Cooked Meals': 'from-emerald-50 to-green-100 text-emerald-700',
  'Bakery & Bread': 'from-amber-50 to-orange-100 text-amber-700',
  'Fruits & Vegetables': 'from-lime-50 to-emerald-100 text-lime-700',
  'Dairy & Beverages': 'from-sky-50 to-cyan-100 text-sky-700',
  'Packaged Food': 'from-slate-100 to-emerald-50 text-slate-700',
  'Grains & Staples': 'from-yellow-50 to-amber-100 text-amber-800',
  Other: 'from-green-50 to-teal-100 text-teal-700',
};

export default function DonationCard({ donation, actions, showDonor = true }) {
  const countdown = useCountdown(donation.expiryTime);
  const isExpired = donation.status === 'Expired' || countdown.expired;
  const imageSrc = resolveAssetUrl(donation.imageUrl);
  const fallbackGrad = CATEGORY_GRADIENTS[donation.category] || CATEGORY_GRADIENTS.Other;

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${
        isExpired ? 'border-rose-200/80 opacity-90' : 'border-slate-200/90'
      }`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={donation.foodName}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`flex h-full w-full flex-col items-center justify-center bg-linear-to-br ${fallbackGrad}`}>
            <Utensils className="h-10 w-10 opacity-70" />
            <span className="mt-2 text-xs font-semibold uppercase tracking-wider opacity-80">
              {donation.category}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StatusBadge status={isExpired && donation.status === 'Available' ? 'Expired' : donation.status} />
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              FOOD_TYPE_STYLES[donation.foodType] || 'bg-slate-100 text-slate-700'
            }`}
          >
            {donation.foodType}
          </span>
        </div>

        <div className="absolute bottom-3 right-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow-xs backdrop-blur-xs ${
              isExpired
                ? 'bg-rose-600/90 text-white'
                : countdown.urgent
                ? 'bg-amber-500/95 text-white'
                : 'bg-white/95 text-[#14532D]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {countdown.label}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#16A34A]">
              {donation.category} · {donation.donationCode}
            </span>
            <h3 className="mt-1 text-base font-bold text-[#1E293B] line-clamp-1">{donation.foodName}</h3>
          </div>
          {donation.distanceKm !== null && donation.distanceKm !== undefined && (
            <span className="shrink-0 rounded-lg bg-[#DCFCE7] px-2 py-0.5 text-xs font-semibold text-[#14532D]">
              {donation.distanceKm} km
            </span>
          )}
        </div>

        <p className="mt-2 text-sm text-slate-600 line-clamp-2">{donation.description}</p>

        <div className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 shrink-0 text-[#16A34A]" />
            <span className="font-semibold text-[#1E293B]">
              {donation.quantity} {donation.quantityUnit}
            </span>
            <span className="text-slate-400">· ~{donation.estimatedMeals || donation.quantity} meals</span>
          </div>

          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
            <span className="line-clamp-1">{donation.pickupAddress}</span>
          </div>

          {showDonor && donation.donor && (
            <p className="text-slate-500">
              Donor:{' '}
              <span className="font-semibold text-slate-700">
                {donation.donor.organizationName || donation.donor.name}
              </span>
            </p>
          )}

          {donation.allergens?.length > 0 && donation.allergens[0] !== 'None' && (
            <div className="flex items-center gap-1.5 text-amber-700">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-1">Allergens: {donation.allergens.join(', ')}</span>
            </div>
          )}
        </div>

        {actions && <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
