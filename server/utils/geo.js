const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Computes Haversine distance in kilometers between two lat/lng points.
 */
const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    Number.isNaN(lat1) ||
    Number.isNaN(lng1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lng2)
  ) {
    return null;
  }

  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

const parseCoordinates = (lat, lng) => {
  if (lat === undefined || lat === null || lat === '' || lng === undefined || lng === null || lng === '') {
    return { lat: null, lng: null };
  }
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (
    Number.isNaN(parsedLat) ||
    Number.isNaN(parsedLng) ||
    parsedLat < -90 ||
    parsedLat > 90 ||
    parsedLng < -180 ||
    parsedLng > 180
  ) {
    return { lat: null, lng: null };
  }
  return { lat: parsedLat, lng: parsedLng };
};

module.exports = { calculateDistanceKm, parseCoordinates };
