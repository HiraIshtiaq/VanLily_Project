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

const CHILD_SELECT = "*, drivers(name, phone, van)";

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

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setChildrenList([]);
      setAbsenceRequests([]);
      setDriverChangeRequests([]);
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
        .select("*, drivers(name, phone, van)")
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
          .select("*, drivers(name, phone, van)")
          .in("new_driver_id", driverIds)
          .order("created_at", { ascending: false });

        driverChangeRows = [...driverChangeRows, ...(incoming || [])];
      }
    }

    if (childrenRes.error) console.warn(childrenRes.error.message);
    if (absencesRes.error) console.warn(absencesRes.error.message);
    if (ownChangesRes.error) console.warn(ownChangesRes.error.message);

    setChildrenList((childrenRes.data || []).map(mapChild));
    setAbsenceRequests((absencesRes.data || []).map(mapAbsenceRequest));
    setDriverChangeRequests(driverChangeRows.map(mapChangeRequest));
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const getChildById = useCallback(
    (id) => childrenList.find((child) => String(child.id) === String(id)),
    [childrenList],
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
      .select("*, drivers(name, phone, van)")
      .single();

    if (error) {
      console.warn("Could not save driver change request:", error.message);
      throw error;
    }

    setDriverChangeRequests((previous) => [
      mapChangeRequest(data),
      ...previous,
    ]);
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
      setDriverChangeRequests((previous) =>
        previous.map((request) =>
          String(request.id) === String(id) ? { ...request, status } : request,
        ),
      );

      const { error } = await supabase
        .from("driver_change_requests")
        .update({ status })
        .eq("id", id);

      if (error) {
        console.warn("Could not update change request:", error.message);
        refresh();
      }
    },
    [refresh],
  );

  const value = useMemo(
    () => ({
      childrenList,
      absenceRequests,
      driverChangeRequests,
      addChild,
      getChildById,
      updateChildStatus,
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
      addChild,
      getChildById,
      updateChildStatus,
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
