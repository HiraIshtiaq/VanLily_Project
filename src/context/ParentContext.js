import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

export const ParentContext = createContext();

const CHILD_SELECT = "*, drivers(name, phone, van, avatar_url, user_id)";

function mapChild(row) {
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
    driverUserId: driver?.user_id || null,
    phone: driver?.phone || "",
    driverPhone: driver?.phone || "",
    van: driver?.van || "",
  };
}

function mapAbsenceRequest(row) {
  return {
    id: row.id,
    childId: row.child_id,
    childName: row.child_name || "",
    date: row.absence_date,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapChangeRequest(row) {
  const driver = row.drivers || null;

  return {
    id: row.id,
    parentId: row.parent_id,
    childId: row.child_id,
    childName: row.child_name,
    className: row.class_name,
    school: row.school,
    schoolId: row.school_id || null,
    parentName: row.parent_name,
    parentPhone: row.parent_phone,
    parentEmail: row.parent_email,
    homeAddress: row.home_address,
    pickupLocation: row.pickup_location,
    instructions: row.instructions,
    newDriverId: row.new_driver_id,
    newDriver: driver?.name || "",
    newDriverPhone: driver?.phone || "",
    van: driver?.van || "",
    pickupTime: row.pickup_time,
    dropTime: row.drop_time,
    status: row.status,
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleDateString()
      : "",
  };
}

function childToRow(child) {
  return {
    id: child.id,
    parent_id: child.parentId || child.parent_id || null,
    driver_id: child.driverId || child.driver_id || null,
    name: child.name,
    class_name: child.className ?? child.class_name ?? "",
    school: child.school ?? "",
    school_id: child.schoolId ?? child.school_id ?? null,
    status: child.status ?? "Assigned",
    home_distance: child.homeDistance ?? child.home_distance ?? "",
    home_minutes: child.homeMinutes ?? child.home_minutes ?? "",
    school_distance: child.schoolDistance ?? child.school_distance ?? "",
    school_minutes: child.schoolMinutes ?? child.school_minutes ?? "",
    pickup_time: child.pickupTime ?? child.pickup_time ?? "",
    arrival_time: child.arrivalTime ?? child.arrival_time ?? "",
    last_updated: child.lastUpdated ?? child.last_updated ?? "",
    home_address: child.homeAddress ?? child.home_address ?? "",
    pickup_location: child.pickupLocation ?? child.pickup_location ?? "",
    pickup_latitude: child.pickupLatitude ?? child.pickup_latitude ?? null,
    pickup_longitude: child.pickupLongitude ?? child.pickup_longitude ?? null,
    avatar_url: child.avatarPath ?? child.avatar_url ?? null,
    instructions: child.instructions ?? "",
    parent_name: child.parentName ?? child.parent_name ?? "",
    parent_email: child.parentEmail ?? child.parent_email ?? "",
    parent_phone: child.parentPhone ?? child.parent_phone ?? "",
  };
}

export function ParentProvider({ children }) {
  const { user } = useContext(AuthContext);

  const [childrenList, setChildrenList] = useState([]);
  const [absenceRequests, setAbsenceRequests] = useState([]);
  const [driverChangeRequests, setDriverChangeRequests] = useState([]);
  const [journeysList, setJourneysList] = useState([]);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setChildrenList([]);
      setAbsenceRequests([]);
      setDriverChangeRequests([]);
      setJourneysList([]);
      return;
    }

    const isParent = user.role === "Parent";
    const isDriver = user.role === "Driver";

    const [childrenRes, absencesRes, ownChangesRes] = await Promise.all([
      isParent
        ? supabase
            .from("children")
            .select(CHILD_SELECT)
            .eq("parent_id", user.id)
            .order("created_at", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      isParent
        ? supabase
            .from("absence_requests")
            .select("*")
            .eq("parent_id", user.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("driver_change_requests")
        .select("*, drivers(name, phone, van, avatar_url, user_id)")
        .eq("parent_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    let driverChangeRows = [...(ownChangesRes.data || [])];

    // Drivers also see change requests addressed to their van.
    if (isDriver) {
      const { data: myDrivers } = await supabase
        .from("drivers")
        .select("id")
        .eq("user_id", user.id);

      const driverIds = (myDrivers || []).map((d) => d.id);

      if (driverIds.length > 0) {
        const { data: incoming } = await supabase
          .from("driver_change_requests")
          .select("*, drivers(name, phone, van, avatar_url, user_id)")
          .in("new_driver_id", driverIds)
          .order("created_at", { ascending: false });

        driverChangeRows = [...driverChangeRows, ...(incoming || [])];
      }
    }

    // Journey rows for this parent's children (RLS already restricts
    // to own children; the embed filter keeps the query explicit).
    let journeyRows = [];
    if (isParent && (childrenRes.data || []).length > 0) {
      const { data } = await supabase
        .from("journeys")
        .select("*")
        .in(
          "child_id",
          (childrenRes.data || []).map((child) => child.id),
        )
        .order("journey_date", { ascending: false });

      journeyRows = data || [];
    }

    if (childrenRes.error) console.warn(childrenRes.error.message);
    if (absencesRes.error) console.warn(absencesRes.error.message);
    if (ownChangesRes.error) console.warn(ownChangesRes.error.message);

    setChildrenList((childrenRes.data || []).map(mapChild));
    setAbsenceRequests((absencesRes.data || []).map(mapAbsenceRequest));
    setDriverChangeRequests(driverChangeRows.map(mapChangeRequest));
    setJourneysList(journeyRows);
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const getChildById = useCallback(
    (id) => childrenList.find((child) => String(child.id) === String(id)),
    [childrenList],
  );

  const getChildJourneys = useCallback(
    (childId) =>
      journeysList.filter(
        (journey) => String(journey.child_id) === String(childId),
      ),
    [journeysList],
  );

  const updateChildStatus = useCallback(
    async (id, status) => {
      setChildrenList((previous) =>
        previous.map((child) =>
          String(child.id) === String(id) ? { ...child, status } : child,
        ),
      );

      const { error } = await supabase
        .from("children")
        .update({ status })
        .eq("id", id);

      if (error) {
        console.warn("Could not update child status:", error.message);
        refresh();
      }
    },
    [refresh],
  );

  // Save map-picked pickup coordinates for own child.
  const updateChildPickupLocation = useCallback(
    async (id, { latitude, longitude }) => {
      const { error } = await supabase
        .from("children")
        .update({
          pickup_latitude: latitude ?? null,
          pickup_longitude: longitude ?? null,
        })
        .eq("id", id);

      if (error) {
        console.warn("Could not save pickup location:", error.message);
        throw error;
      }

      setChildrenList((previous) =>
        previous.map((child) =>
          String(child.id) === String(id)
            ? {
                ...child,
                pickupLatitude: latitude ?? null,
                pickupLongitude: longitude ?? null,
              }
            : child,
        ),
      );
    },
    [],
  );

  // Save/replace the child's profile photo (private child-photos bucket).
  const updateChildAvatar = useCallback(async (id, avatarPath) => {
    const { error } = await supabase
      .from("children")
      .update({ avatar_url: avatarPath || null })
      .eq("id", id);

    if (error) {
      console.warn("Could not save child photo:", error.message);
      throw error;
    }

    setChildrenList((previous) =>
      previous.map((child) =>
        String(child.id) === String(id)
          ? { ...child, avatarPath: avatarPath || null }
          : child,
      ),
    );
  }, []);

  const addChild = useCallback(
    async (child) => {
      const row = childToRow(child);

      const { data, error } = await supabase
        .from("children")
        .upsert(row, { onConflict: "id" })
        .select(CHILD_SELECT)
        .single();

      if (error) {
        console.warn("Could not save child:", error.message);
        throw error;
      }

      const mapped = mapChild(data);

      setChildrenList((previous) => {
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
    },
    [],
  );

  const addAbsenceRequest = useCallback(async (request) => {
    const { data, error } = await supabase
      .from("absence_requests")
      .insert({
        parent_id: user?.id,
        child_id: request.childId,
        absence_date: request.date || request.absence_date || "",
        reason: request.reason || "",
        status: "Pending",
      })
      .select()
      .single();

    if (error) {
      console.warn("Could not save absence request:", error.message);
      throw error;
    }

    setAbsenceRequests((previous) => [
      mapAbsenceRequest(data),
      ...previous,
    ]);
  }, [user?.id]);

  const addDriverChangeRequest = useCallback(async (request) => {
    const { data, error } = await supabase
      .from("driver_change_requests")
      .insert({
        parent_id: user?.id,
        child_id: request.childId,
        new_driver_id: request.newDriverId,
        child_name: request.childName || "",
        class_name: request.className || "",
        school: request.school || "",
        school_id: request.schoolId || request.school_id || null,
        parent_name: request.parentName || "",
        parent_phone: request.parentPhone || "",
        parent_email: request.parentEmail || "",
        home_address: request.homeAddress || "",
        pickup_location: request.pickupLocation || "",
        instructions: request.instructions || "",
        pickup_time: request.pickupTime || "",
        drop_time: request.dropTime || "",
        status: "Pending",
      })
      .select("*, drivers(name, phone, van, avatar_url, user_id)")
      .single();

    if (error) {
      console.warn("Could not save driver change request:", error.message);
      throw error;
    }

    setDriverChangeRequests((previous) => [
      mapChangeRequest(data),
      ...previous,
    ]);

    // Let the requested driver know a change request is waiting.
    const newDriverUserId = data?.drivers?.user_id;
    if (newDriverUserId) {
      await supabase.from("notifications").insert({
        recipient_id: newDriverUserId,
        recipient_role: "driver",
        title: "Driver Change Request",
        message: `${data.parent_name || "A parent"} wants to move ${data.child_name || "a child"} to your van (${data.school || "school not specified"}).`,
        type: "driver_change",
        related_id: String(data.id),
        is_read: false,
      });
    }
  }, [user?.id]);

  const getDriverChangeRequests = useCallback(
    (driverId) =>
      driverChangeRequests.filter(
        (request) => request.newDriverId === driverId,
      ),
    [driverChangeRequests],
  );

  const updateDriverChangeRequest = useCallback(
    async (id, status) => {
      const request = driverChangeRequests.find(
        (item) => String(item.id) === String(id),
      );

      setDriverChangeRequests((previous) =>
        previous.map((item) =>
          String(item.id) === String(id) ? { ...item, status } : item,
        ),
      );

      const { error } = await supabase
        .from("driver_change_requests")
        .update({ status })
        .eq("id", id);

      if (error) {
        console.warn("Could not update change request:", error.message);
        refresh();
        return;
      }

      // Tell the parent when the new driver accepts or rejects.
      if (
        request?.parentId &&
        (status === "Accepted" || status === "Rejected")
      ) {
        const verb = status === "Accepted" ? "accepted" : "rejected";
        await supabase.from("notifications").insert({
          recipient_id: request.parentId,
          recipient_role: "parent",
          title: `Driver Change ${status}`,
          message: `${request.newDriver || "The driver"} ${verb} the driver change request for ${request.childName || "your child"}.`,
          type: "driver_change",
          related_id: String(id),
          is_read: false,
        });
      }
    },
    [driverChangeRequests, refresh],
  );

  const value = useMemo(
    () => ({
      childrenList,
      absenceRequests,
      driverChangeRequests,
      journeysList,
      addChild,
      getChildById,
      getChildJourneys,
      updateChildStatus,
      updateChildPickupLocation,
      updateChildAvatar,
      addAbsenceRequest,
      addDriverChangeRequest,
      getDriverChangeRequests,
      updateDriverChangeRequest,
      refresh,
    }),
    [
      childrenList,
      absenceRequests,
      driverChangeRequests,
      journeysList,
      addChild,
      getChildById,
      getChildJourneys,
      updateChildStatus,
      updateChildPickupLocation,
      updateChildAvatar,
      addAbsenceRequest,
      addDriverChangeRequest,
      getDriverChangeRequests,
      updateDriverChangeRequest,
      refresh,
    ],
  );

  return (
    <ParentContext.Provider value={value}>{children}</ParentContext.Provider>
  );
}
