/**
 * Haversine formula helpers — mirrors Laravel's GeoHelper
 */

const EARTH_RADIUS_METERS = 6371000;

const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Distance between two GPS coords, in metres.
 */
const distanceInMeters = (lat1, lon1, lat2, lon2) => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
};

/**
 * Speed in km/h given two points and time interval in seconds.
 */
const speedKmh = (lat1, lon1, lat2, lon2, timeIntervalSeconds) => {
  if (timeIntervalSeconds <= 0) return 0;
  const distanceKm = distanceInMeters(lat1, lon1, lat2, lon2) / 1000;
  const timeHours = timeIntervalSeconds / 3600;
  return distanceKm / timeHours;
};

/**
 * Whether a point is within `radiusMeters` of another point.
 */
const isWithinRadius = (lat1, lon1, lat2, lon2, radiusMeters) => {
  return distanceInMeters(lat1, lon1, lat2, lon2) <= radiusMeters;
};

/**
 * Total route distance from an array of { latitude, longitude } objects, in km.
 */
const totalRouteDistanceKm = (points) => {
  if (!points || points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distanceInMeters(
      parseFloat(points[i - 1].latitude),
      parseFloat(points[i - 1].longitude),
      parseFloat(points[i].latitude),
      parseFloat(points[i].longitude),
    );
  }
  return parseFloat((total / 1000).toFixed(3));
};

module.exports = {
  distanceInMeters,
  speedKmh,
  isWithinRadius,
  totalRouteDistanceKm,
};
