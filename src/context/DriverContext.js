import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { DRIVER_WITH_SCHOOLS_SELECT, mapDriverSchools } from "../lib/driverSchools";
import { AuthContext } from "./AuthContext";

export const DriverContext = createContext();

const CHILD_SELECT = "*, drivers(name, phone, van)";
const DRIVER_SELECT = DRIVER_WITH_SCHOOLS_SELECT;

function mapDriver(row) {
  if (!row) return null;

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    phone: row.phone,
    van: row.van,
    capacity: row.capacity,
    schools: mapDriverSchools(row),
    availableSeats: row.capacity || 0,
  };
}

function mapStudent(row) {
  const driver = row.drivers || null;

  return {
    id: row.id,
    name: row.name,
    className: row.class_name,
    school: row.school,
    schoolId: row.school_id || null,
    status: row.status,
    homeDistance: row.home_distance,
    homeMinutes: row.home_minutes,
    schoolDistance: row.school_distance,
    schoolMinutes: row.school_minutes,
    pickupTime: row.pickup_time,
    arrivalTime: row.arrival_time,
    lastUpdated: row.last_updated,
    homeAddress: row.home_address,
    pickupLocation: row.pickup_location,
    instructions: row.instructions,
    parentName: row.parent_name,
    parentEmail: row.parent_email,
    parentPhone: row.parent_phone,
    parentId: row.parent_id,
    driverId: row.driver_id,
    driver: driver?.name || "",
    driverName: driver?.name || "",
    phone: driver?.phone || "",
    driverPhone: driver?.phone || "",
    van: driver?.van || "",
  };
}

function studentToRow(student) {
  return {
    id: student.id,
    parent_id: student.parentId || student.parent_id || null,
    driver_id: student.driverId || student.driver_id || null,
    name: student.name,
    class_name: student.className ?? student.class_name ?? "",
    school: student.school ?? "",
    school_id: student.schoolId ?? student.school_id ?? null,
    status: student.status ?? "Assigned",
    home_distance: student.homeDistance ?? student.home_distance ?? "",
    home_minutes: student.homeMinutes ?? student.home_minutes ?? "",
    school_distance: student.schoolDistance ?? student.school_distance ?? "",
    school_minutes: student.schoolMinutes ?? student.school_minutes ?? "",
    pickup_time: student.pickupTime ?? student.pickup_time ?? "",
    arrival_time: student.arrivalTime ?? student.arrival_time ?? "",
    last_updated: student.lastUpdated ?? student.last_updated ?? "",
    home_address: student.homeAddress ?? student.home_address ?? "",
    pickup_location: student.pickupLocation ?? student.pickup_location ?? "",
    instructions: student.instructions ?? "",
    parent_name: student.parentName ?? student.parent_name ?? "",
    parent_email: student.parentEmail ?? student.parent_email ?? "",
    parent_phone: student.parentPhone ?? student.parent_phone ?? "",
  };
}

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function DriverProvider({ children }) {
  const { user } = useContext(AuthContext);

  const [driver, setDriver] = useState(null);
  const [students, setStudents] = useState([]);

  const refresh = useCallback(async () => {
    if (!user?.id || user.role !== "Driver") {
      setDriver(null);
      setStudents([]);
      return;
    }

    // Find the driver record linked to this account. Fall back to a
    // phone-number match for driver rows created before linking existed.
    let { data: driverRow } = await supabase
      .from("drivers")
      .select(DRIVER_SELECT)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!driverRow && user.phone) {
      const { data: byPhone } = await supabase
        .from("drivers")
        .select(DRIVER_SELECT)
        .eq("phone", user.phone)
        .maybeSingle();

      driverRow = byPhone;

      // Link the record to this account so future lookups are exact.
      if (driverRow && !driverRow.user_id) {
        await supabase
          .from("drivers")
          .update({ user_id: user.id })
          .eq("id", driverRow.id);
        driverRow = { ...driverRow, user_id: user.id };
      }
    }

    // First login as a driver: create a driver record for this account.
    if (!driverRow) {
      const { data: created, error } = await supabase
        .from("drivers")
        .insert({
          user_id: user.id,
          name: user.name || "Driver",
          phone: user.phone || "",
          van: "",
          capacity: 14,
        })
        .select(DRIVER_SELECT)
        .single();

      if (error) {
        console.warn("Could not create driver record:", error.message);
        setDriver(null);
        setStudents([]);
        return;
      }

      driverRow = created;
    }

    const mappedDriver = mapDriver(driverRow);
    setDriver(mappedDriver);

    const { data: studentRows, error } = await supabase
      .from("children")
      .select(CHILD_SELECT)
      .eq("driver_id", driverRow.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.warn("Could not load students:", error.message);
      setStudents([]);
      return;
    }

    setStudents((studentRows || []).map(mapStudent));
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const getDriverStudents = useCallback(
    (driverId) =>
      students.filter(
        (student) => String(student.driverId) === String(driverId),
      ),
    [students],
  );

  const addStudent = useCallback(async (student) => {
    const row = studentToRow(student);

    // New-child requests use temporary ids like "NEW-1" — let the
    // database generate a real uuid for those.
    if (!isUuid(row.id)) {
      delete row.id;
    }

    const { data, error } = await supabase
      .from("children")
      .upsert(row, { onConflict: "id" })
      .select(CHILD_SELECT)
      .single();

    if (error) {
      console.warn("Could not save student:", error.message);
      throw error;
    }

    const mapped = mapStudent(data);

    setStudents((previous) => {
      const exists = previous.some(
        (item) => String(item.id) === String(mapped.id),
      );
      return exists
        ? previous.map((item) =>
            String(item.id) === String(mapped.id) ? mapped : item,
          )
        : [...previous, mapped];
    });

    return mapped;
  }, []);

  const removeStudent = useCallback(async (studentId) => {
    setStudents((previous) =>
      previous.filter((student) => String(student.id) !== String(studentId)),
    );

    const { error } = await supabase
      .from("children")
      .delete()
      .eq("id", studentId);

    if (error) {
      console.warn("Could not remove student:", error.message);
    }
  }, []);

  // ---- School management -------------------------------------
  // Schools live in two tables: `schools` (shared name catalog) and
  // `driver_schools` (this driver's links + route details).

  const addSchool = useCallback(
    async ({ name, pickupTime = "", dropTime = "", pickupAreas = [], dropAreas = [] }) => {
      if (!driver?.id || !name?.trim()) return null;

      // Find or create the catalog school by name.
      let schoolId;
      const { data: existing } = await supabase
        .from("schools")
        .select("id")
        .eq("name", name.trim())
        .maybeSingle();

      if (existing) {
        schoolId = existing.id;
      } else {
        const { data: created, error: schoolError } = await supabase
          .from("schools")
          .insert({ name: name.trim() })
          .select("id")
          .single();

        if (schoolError) {
          console.warn("Could not create school:", schoolError.message);
          throw schoolError;
        }
        schoolId = created.id;
      }

      const { error } = await supabase.from("driver_schools").upsert({
        driver_id: driver.id,
        school_id: schoolId,
        pickup_time: pickupTime,
        drop_time: dropTime,
        pickup_areas: pickupAreas,
        drop_areas: dropAreas,
      });

      if (error) {
        console.warn("Could not link school:", error.message);
        throw error;
      }

      await refresh();
      return schoolId;
    },
    [driver, refresh],
  );

  const updateSchool = useCallback(
    async (school, { name, pickupTime, dropTime, pickupAreas, dropAreas }) => {
      if (!driver?.id || !school?.schoolId) return;

      // Rename the catalog entry when the name changed.
      const newName = name?.trim();
      if (newName && newName !== school.name) {
        const { error: renameError } = await supabase
          .from("schools")
          .update({ name: newName })
          .eq("id", school.schoolId);

        if (renameError) {
          console.warn("Could not rename school:", renameError.message);
          throw renameError;
        }
      }

      const { error } = await supabase
        .from("driver_schools")
        .update({
          pickup_time: pickupTime ?? school.pickupTime ?? "",
          drop_time: dropTime ?? school.dropTime ?? "",
          pickup_areas: pickupAreas ?? school.pickupAreas ?? [],
          drop_areas: dropAreas ?? school.dropAreas ?? [],
        })
        .eq("driver_id", driver.id)
        .eq("school_id", school.schoolId);

      if (error) {
        console.warn("Could not update school link:", error.message);
        throw error;
      }

      await refresh();
    },
    [driver, refresh],
  );

  const removeSchool = useCallback(
    async (schoolId) => {
      if (!driver?.id || !schoolId) return;

      const { error } = await supabase
        .from("driver_schools")
        .delete()
        .eq("driver_id", driver.id)
        .eq("school_id", schoolId);

      if (error) {
        console.warn("Could not remove school:", error.message);
        throw error;
      }

      await refresh();
    },
    [driver, refresh],
  );

  const addDriverAbsence = useCallback(async (absence) => {
    if (!driver?.id) return;

    const { error } = await supabase.from("driver_absences").insert({
      driver_id: driver.id,
      absence_date: absence.date || absence.absence_date || "",
      service: absence.service || "Both",
      message: absence.message || "",
    });

    if (error) {
      console.warn("Could not save driver absence:", error.message);
    }
  }, [driver]);

  const value = useMemo(
    () => ({
      driver,
      students,
      addStudent,
      removeStudent,
      getDriverStudents,
      addDriverAbsence,
      addSchool,
      updateSchool,
      removeSchool,
      refresh,
    }),
    [
      driver,
      students,
      addStudent,
      removeStudent,
      getDriverStudents,
      addDriverAbsence,
      addSchool,
      updateSchool,
      removeSchool,
      refresh,
    ],
  );

  return (
    <DriverContext.Provider value={value}>{children}</DriverContext.Provider>
  );
}
