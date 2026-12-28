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

const CHILD_SELECT = "*, drivers(name, phone, van, avatar_url)";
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
    avatarUrl: row.avatar_url || null,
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
    pickupLatitude: row.pickup_latitude ?? null,
    pickupLongitude: row.pickup_longitude ?? null,
    avatarPath: row.avatar_url || null,
    instructions: row.instructions,
    parentName: row.parent_name,
    parentEmail: row.parent_email,
    parentPhone: row.parent_phone,
    parentId: row.parent_id,
    driverId: row.driver_id,
    driver: driver?.name || "",
    driverName: driver?.name || "",
    driverAvatar: driver?.avatar_url || null,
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
    pickup_latitude: student.pickupLatitude ?? student.pickup_latitude ?? null,
    pickup_longitude: student.pickupLongitude ?? student.pickup_longitude ?? null,
    avatar_url: student.avatarPath ?? student.avatar_url ?? null,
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
  const [journeys, setJourneys] = useState([]);

  const refresh = useCallback(async () => {
    if (!user?.id || user.role !== "Driver") {
      setDriver(null);
      setStudents([]);
      setJourneys([]);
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
        setJourneys([]);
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
      setJourneys([]);
      return;
    }

    const studentList = (studentRows || []).map(mapStudent);
    setStudents(studentList);

    const childIds = studentList.map((student) => student.id);
    if (childIds.length === 0) {
      setJourneys([]);
      return;
    }

    const { data: journeyRows, error: journeyError } = await supabase
      .from("journeys")
      .select("*")
      .in("child_id", childIds)
      .order("journey_date", { ascending: false });

    if (journeyError) {
      console.warn("Could not load journeys:", journeyError.message);
      setJourneys([]);
      return;
    }

    setJourneys(journeyRows || []);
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

  // Parents affected by a school change: parents of children assigned
  // to this driver at that school, plus parents with a pending request
  // to this driver for that school.
  const getAffectedParentIds = useCallback(
    async (school) => {
      if (!driver?.id || !school?.schoolId) return [];

      const [kidsRes, reqsRes] = await Promise.all([
        supabase
          .from("children")
          .select("parent_id")
          .eq("driver_id", driver.id)
          .eq("school_id", school.schoolId),
        supabase
          .from("transport_requests")
          .select("parent_id")
          .eq("driver_id", driver.id)
          .eq("school_id", school.schoolId)
          .eq("status", "Pending"),
      ]);

      const ids = new Set();
      [...(kidsRes.data || []), ...(reqsRes.data || [])].forEach((row) => {
        if (row.parent_id) ids.add(row.parent_id);
      });
      return [...ids];
    },
    [driver],
  );

  const notifyParents = useCallback(
    async (parentIds, { title, message }) => {
      for (const parentId of parentIds) {
        const { error } = await supabase.from("notifications").insert({
          recipient_id: parentId,
          recipient_role: "parent",
          title,
          message,
          type: "school",
          related_id: "",
          is_read: false,
        });
        if (error) {
          console.warn("Could not notify parent:", error.message);
        }
      }
    },
    [],
  );

  // Keep denormalized school names in sync when a school is renamed.
  const syncSchoolName = useCallback(
    async (school, newName) => {
      if (!driver?.id || !school?.schoolId || !newName || newName === school.name) {
        return;
      }

      await Promise.all([
        supabase
          .from("children")
          .update({ school: newName })
          .eq("driver_id", driver.id)
          .eq("school_id", school.schoolId),
        supabase
          .from("fees")
          .update({ school: newName })
          .eq("driver_id", driver.id)
          .eq("school", school.name),
        supabase
          .from("transport_requests")
          .update({ school: newName })
          .eq("driver_id", driver.id)
          .eq("school_id", school.schoolId),
        supabase
          .from("driver_change_requests")
          .update({ school: newName })
          .eq("new_driver_id", driver.id)
          .eq("school_id", school.schoolId),
      ]);
    },
    [driver],
  );

  // ---- School management -------------------------------------
  // Schools live in two tables: `schools` (shared name catalog) and
  // `driver_schools` (this driver's links + route details).

  const addSchool = useCallback(
    async ({
      name,
      pickupTime = "",
      dropTime = "",
      pickupAreas = [],
      dropAreas = [],
      latitude = null,
      longitude = null,
    }) => {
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

      // Optional map coordinates live on the shared school record.
      if (latitude != null || longitude != null) {
        await supabase
          .from("schools")
          .update({
            latitude: latitude ?? null,
            longitude: longitude ?? null,
          })
          .eq("id", schoolId);
      }

      await refresh();

      // Let parents who already requested this driver know the school
      // is now served.
      const school = {
        schoolId,
        name: name.trim(),
        pickupTime,
        dropTime,
        pickupAreas,
        dropAreas,
      };
      const parentIds = await getAffectedParentIds(school);
      await notifyParents(parentIds, {
        title: "New School on Route",
        message: `${driver.name} now provides transport to ${school.name} (pickup ${pickupTime || "TBD"}, drop ${dropTime || "TBD"}).`,
      });

      return schoolId;
    },
    [driver, refresh, getAffectedParentIds, notifyParents],
  );

  const updateSchool = useCallback(
    async (school, {
      name,
      pickupTime,
      dropTime,
      pickupAreas,
      dropAreas,
      latitude,
      longitude,
    }) => {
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

        await syncSchoolName(school, newName);
      }

      // Optional coordinates live on the shared school record.
      if (latitude !== undefined || longitude !== undefined) {
        const coordUpdate = {};
        if (latitude !== undefined) coordUpdate.latitude = latitude;
        if (longitude !== undefined) coordUpdate.longitude = longitude;

        const { error: coordError } = await supabase
          .from("schools")
          .update(coordUpdate)
          .eq("id", school.schoolId);

        if (coordError) {
          console.warn("Could not update school coordinates:", coordError.message);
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

      const updatedName = newName || school.name;
      const parentIds = await getAffectedParentIds(school);
      await notifyParents(parentIds, {
        title: "School Route Updated",
        message: `${driver.name} updated route details for ${updatedName} (pickup ${pickupTime ?? school.pickupTime ?? "TBD"}, drop ${dropTime ?? school.dropTime ?? "TBD"}).`,
      });
    },
    [driver, refresh, getAffectedParentIds, notifyParents, syncSchoolName],
  );

  const removeSchool = useCallback(
    async (school) => {
      if (!driver?.id || !school?.schoolId) return;

      const { error } = await supabase
        .from("driver_schools")
        .delete()
        .eq("driver_id", driver.id)
        .eq("school_id", school.schoolId);

      if (error) {
        console.warn("Could not remove school:", error.message);
        throw error;
      }

      await refresh();

      // Warn affected parents; existing children/requests are kept,
      // but new requests to this driver+school are now blocked.
      const parentIds = await getAffectedParentIds(school);
      await notifyParents(parentIds, {
        title: "School Service Ended",
        message: `${driver.name} no longer provides transport to ${school.name}. Use Find Drivers to choose another eligible driver. Existing arrangements are unchanged.`,
      });
    },
    [driver, refresh, getAffectedParentIds, notifyParents],
  );

  // Save optional pickup coordinates for a student (used by the
  // parent tracking map; only set when the driver enters them).
  const updatePickupCoordinates = useCallback(
    async (childId, { latitude, longitude }) => {
      const { error } = await supabase
        .from("children")
        .update({
          pickup_latitude: latitude ?? null,
          pickup_longitude: longitude ?? null,
        })
        .eq("id", childId);

      if (error) {
        console.warn("Could not save pickup coordinates:", error.message);
        throw error;
      }

      setStudents((previous) =>
        previous.map((student) =>
          String(student.id) === String(childId)
            ? { ...student, pickupLatitude: latitude, pickupLongitude: longitude }
            : student,
        ),
      );
    },
    [],
  );

  const updateDriverDetails = useCallback(
    async ({ van, capacity, avatarUrl }) => {
      if (!driver?.id) return;

      const updates = {};
      if (van !== undefined) updates.van = van;
      if (capacity !== undefined) updates.capacity = Number(capacity) || 0;
      if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;

      const { error } = await supabase
        .from("drivers")
        .update(updates)
        .eq("id", driver.id);

      if (error) {
        console.warn("Could not update driver details:", error.message);
        throw error;
      }

      await refresh();
    },
    [driver, refresh],
  );

  // ---- Journeys -------------------------------------------------
  // One row per child+direction+date. 'scheduled' rows can exist for
  // future dates; the unique constraint prevents duplicates.

  const getChildJourneys = useCallback(
    (childId) =>
      journeys.filter(
        (journey) => String(journey.child_id) === String(childId),
      ),
    [journeys],
  );

  const upsertJourneyRow = useCallback(
    async ({ childId, direction, journeyDate }) => {
      const { data, error } = await supabase
        .from("journeys")
        .upsert(
          {
            child_id: childId,
            driver_id: driver?.id || null,
            direction,
            journey_date: journeyDate,
            stage: "scheduled",
          },
          { onConflict: "child_id,direction,journey_date" },
        )
        .select()
        .single();

      if (error) {
        console.warn("Could not save journey:", error.message);
        throw error;
      }

      setJourneys((previous) => {
        const exists = previous.some((item) => item.id === data.id);
        return exists
          ? previous.map((item) => (item.id === data.id ? data : item))
          : [data, ...previous];
      });

      return data;
    },
    [driver],
  );

  // Advance a journey to the next stage. Also mirrors a short status
  // onto children.status so existing badges stay meaningful.
  const advanceJourney = useCallback(
    async (journey, nextStage) => {
      if (!journey || !nextStage) return;

      const now = new Date().toISOString();
      const completed =
        nextStage === "arrived_school" || nextStage === "arrived_home";

      const updates = {
        stage: nextStage,
        updated_at: now,
        ...(journey.stage === "scheduled" ? { started_at: now } : {}),
        ...(completed ? { completed_at: now } : {}),
      };

      const { data, error } = await supabase
        .from("journeys")
        .update(updates)
        .eq("id", journey.id)
        .select()
        .single();

      if (error) {
        console.warn("Could not update journey:", error.message);
        throw error;
      }

      setJourneys((previous) =>
        previous.map((item) => (item.id === data.id ? data : item)),
      );

      const statusLabel = {
        en_route_pickup: "Driver on the way",
        picked_up: "Picked Up",
        en_route_school: "On the way to school",
        en_route_home: "On the way home",
        arrived_school: "Arrived at school",
        arrived_home: "Arrived home",
      }[nextStage];

      if (statusLabel) {
        await supabase
          .from("children")
          .update({
            status: statusLabel,
            last_updated: new Date().toLocaleString(),
          })
          .eq("id", journey.child_id);

        setStudents((previous) =>
          previous.map((student) =>
            String(student.id) === String(journey.child_id)
              ? { ...student, status: statusLabel }
              : student,
          ),
        );
      }

      // Push + in-app update to the child's parent for each stage
      // transition (picked up, reached school, return journey, home…).
      const stageMessage = {
        en_route_pickup: "is on the way to pick up",
        picked_up: "has been picked up",
        en_route_school: "is on the way to school",
        en_route_home: "is on the way home",
        arrived_school: "has been dropped at school",
        arrived_home: "has been dropped at home",
      }[nextStage];

      if (stageMessage) {
        const { data: childRow } = await supabase
          .from("children")
          .select("parent_id, name")
          .eq("id", journey.child_id)
          .maybeSingle();

        if (childRow?.parent_id) {
          await supabase.from("notifications").insert({
            recipient_id: childRow.parent_id,
            recipient_role: "parent",
            title: "Journey Update",
            message: `${childRow.name || "Your child"} ${stageMessage}.`,
            type: "journey",
            related_id: String(journey.child_id),
            is_read: false,
          });
        }
      }

      return data;
    },
    [],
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
      updateDriverDetails,
      updatePickupCoordinates,
      journeys,
      getChildJourneys,
      upsertJourneyRow,
      advanceJourney,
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
      updateDriverDetails,
      updatePickupCoordinates,
      journeys,
      getChildJourneys,
      upsertJourneyRow,
      advanceJourney,
      refresh,
    ],
  );

  return (
    <DriverContext.Provider value={value}>{children}</DriverContext.Provider>
  );
}
