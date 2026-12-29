import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useToday } from "../hooks/useToday";
import {
  DRIVER_WITH_SCHOOLS_SELECT,
  mapDriverSchools,
} from "../lib/driverSchools";
import { CHILD_STATUS_BY_STAGE, childStatusForDay } from "../lib/journey";
import { supabase } from "../lib/supabase";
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
    pickup_longitude:
      student.pickupLongitude ?? student.pickup_longitude ?? null,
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
  const today = useToday();

  const [savedStudents, setStudents] = useState([]);
  const [journeys, setJourneys] = useState([]);

  const [loadedFor, setLoadedFor] = useState(null);
  const userId = user?.id;
  const loaded = Boolean(userId) && loadedFor === userId;

  const refresh = useCallback(async () => {
    if (!user?.id || user.role !== "Driver") {
      setDriver(null);
      setStudents([]);
      setJourneys([]);
      return;
    }

    let { data: driverRow, error: driverError } = await supabase
      .from("drivers")
      .select(DRIVER_SELECT)
      .eq("user_id", user.id)
      .maybeSingle();

    if (driverError) {
      console.warn("Could not load driver:", driverError.message);
      return;
    }

    if (!driverRow && user.phone) {
      const { data: byPhone } = await supabase
        .from("drivers")
        .select(DRIVER_SELECT)
        .eq("phone", user.phone)
        .maybeSingle();

      driverRow = byPhone;

      if (driverRow && !driverRow.user_id) {
        await supabase
          .from("drivers")
          .update({ user_id: user.id })
          .eq("id", driverRow.id);
        driverRow = { ...driverRow, user_id: user.id };
      }
    }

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
      return;
    }

    setJourneys(journeyRows || []);
  }, [user]);

  useEffect(() => {
    refresh().finally(() => setLoadedFor(userId));
  }, [refresh, userId, today]);

  const students = useMemo(
    () =>
      savedStudents.map((student) => ({
        ...student,
        status: childStatusForDay(student, journeys, today),
      })),
    [savedStudents, journeys, today],
  );

  const addStudent = useCallback(async (student) => {
    const row = studentToRow(student);

    if (!isUuid(row.id)) {
      delete row.id;
    }

    for (const column of [
      "pickup_latitude",
      "pickup_longitude",
      "avatar_url",
    ]) {
      if (row[column] == null) delete row[column];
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

  const notifyParents = useCallback(async (parentIds, { title, message }) => {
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
  }, []);

  const syncSchoolName = useCallback(
    async (school, newName) => {
      if (
        !driver?.id ||
        !school?.schoolId ||
        !newName ||
        newName === school.name
      ) {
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
    async (
      school,
      {
        name,
        pickupTime,
        dropTime,
        pickupAreas,
        dropAreas,
        latitude,
        longitude,
      },
    ) => {
      if (!driver?.id || !school?.schoolId) return;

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

      if (latitude !== undefined || longitude !== undefined) {
        const coordUpdate = {};
        if (latitude !== undefined) coordUpdate.latitude = latitude;
        if (longitude !== undefined) coordUpdate.longitude = longitude;

        const { error: coordError } = await supabase
          .from("schools")
          .update(coordUpdate)
          .eq("id", school.schoolId);

        if (coordError) {
          console.warn(
            "Could not update school coordinates:",
            coordError.message,
          );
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

      const parentIds = await getAffectedParentIds(school);
      await notifyParents(parentIds, {
        title: "School Service Ended",
        message: `${driver.name} no longer provides transport to ${school.name}. Use Find Drivers to choose another eligible driver. Existing arrangements are unchanged.`,
      });
    },
    [driver, refresh, getAffectedParentIds, notifyParents],
  );

  const updateDriverDetails = useCallback(
    async ({ van, capacity, avatarUrl }) => {
      if (!driver?.id) throw new Error("Driver record not loaded");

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

  const getChildJourneys = useCallback(
    (childId) =>
      journeys.filter(
        (journey) => String(journey.child_id) === String(childId),
      ),
    [journeys],
  );

  const ensureJourneyRow = useCallback(
    async ({ childId, direction, journeyDate }) => {
      const { data: created, error: createError } = await supabase
        .from("journeys")
        .upsert(
          {
            child_id: childId,
            driver_id: driver?.id || null,
            direction,
            journey_date: journeyDate,
            stage: "scheduled",
          },
          {
            onConflict: "child_id,direction,journey_date",
            ignoreDuplicates: true,
          },
        )
        .select();

      let data = created?.[0];
      let error = createError;
      if (!error && !data) {
        ({ data, error } = await supabase
          .from("journeys")
          .select("*")
          .eq("child_id", childId)
          .eq("direction", direction)
          .eq("journey_date", journeyDate)
          .single());
      }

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

        .eq("stage", journey.stage)
        .select()
        .maybeSingle();

      if (error || !data) {
        console.warn("Could not update journey:", error?.message);
        refresh();
        throw error || new Error("Journey changed meanwhile");
      }

      setJourneys((previous) =>
        previous.map((item) => (item.id === data.id ? data : item)),
      );

      const statusLabel = CHILD_STATUS_BY_STAGE[nextStage];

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
            message:
              nextStage === "en_route_pickup"
                ? `The van is on the way to pick up ${childRow.name || "your child"}.`
                : `${childRow.name || "Your child"} ${stageMessage}.`,
            type: "journey",
            related_id: String(journey.child_id),
            is_read: false,
          });
        }
      }

      return data;
    },
    [refresh],
  );

  const addDriverAbsence = useCallback(
    async (absence) => {
      if (!driver?.id) return false;

      const { error } = await supabase.from("driver_absences").insert({
        driver_id: driver.id,
        absence_date: absence.date || absence.absence_date || "",
        service: absence.service || "Both",
        message: absence.message || "",
      });

      if (error) {
        console.warn("Could not save driver absence:", error.message);
        return false;
      }
      return true;
    },
    [driver],
  );

  const value = useMemo(
    () => ({
      driver,
      students,
      addStudent,
      addDriverAbsence,
      addSchool,
      updateSchool,
      removeSchool,
      updateDriverDetails,
      journeys,
      getChildJourneys,
      ensureJourneyRow,
      advanceJourney,
      refresh,
      loaded,
    }),
    [
      driver,
      students,
      addStudent,
      addDriverAbsence,
      addSchool,
      updateSchool,
      removeSchool,
      updateDriverDetails,
      journeys,
      getChildJourneys,
      ensureJourneyRow,
      advanceJourney,
      refresh,
      loaded,
    ],
  );

  return (
    <DriverContext.Provider value={value}>{children}</DriverContext.Provider>
  );
}
