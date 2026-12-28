import { supabase } from "./supabase";

// Loads drivers together with the schools they serve. Each school
// entry keeps the shape the UI already expects:
// { schoolId, name, pickupTime, dropTime, pickupAreas, dropAreas }
export const DRIVER_WITH_SCHOOLS_SELECT =
  "*, driver_schools(school_id, pickup_time, drop_time, pickup_areas, drop_areas, schools(name, latitude, longitude))";

export function mapDriverSchools(row) {
  const links = row.driver_schools || [];

  return links.map((link) => ({
    schoolId: link.school_id,
    name: link.schools?.name || "",
    pickupTime: link.pickup_time || "",
    dropTime: link.drop_time || "",
    pickupAreas: link.pickup_areas || [],
    dropAreas: link.drop_areas || [],
    latitude: link.schools?.latitude ?? null,
    longitude: link.schools?.longitude ?? null,
  }));
}

export function mapDriver(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    van: row.van,
    capacity: row.capacity,
    avatarUrl: row.avatar_url || null,
    schools: mapDriverSchools(row),
    availableSeats: row.capacity || 0,
  };
}

export async function fetchDriversWithSchools() {
  const { data, error } = await supabase
    .from("drivers")
    .select(DRIVER_WITH_SCHOOLS_SELECT);

  if (error) {
    console.warn("Could not load drivers:", error.message);
    return [];
  }

  return (data || []).map(mapDriver);
}

// Finds the schools.id for a driver + school name pair.
export async function findSchoolLink(driverId, schoolName) {
  const { data, error } = await supabase
    .from("driver_schools")
    .select("school_id, schools!inner(name)")
    .eq("driver_id", driverId)
    .eq("schools.name", schoolName)
    .maybeSingle();

  if (error) {
    console.warn("Could not find school link:", error.message);
    return null;
  }

  return data || null;
}
