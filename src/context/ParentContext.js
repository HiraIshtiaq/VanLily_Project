import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useToday } from "../hooks/useToday";
import { childStatusForDay } from "../lib/journey";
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
    monthlyFee: row.monthly_fee,
    status: row.status,
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleDateString()
      : "",
  };
}

export function ParentProvider({ children }) {
  const { user } = useContext(AuthContext);

  const today = useToday();

  const [savedChildren, setChildrenList] = useState([]);
  const [driverChangeRequests, setDriverChangeRequests] = useState([]);
  const [journeysList, setJourneysList] = useState([]);

  const [loadedFor, setLoadedFor] = useState(null);
  const userId = user?.id;
  const loaded = Boolean(userId) && loadedFor === userId;

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setChildrenList([]);
      setDriverChangeRequests([]);
      setJourneysList([]);
      return;
    }

    const isParent = user.role === "Parent";
    const isDriver = user.role === "Driver";

    const [childrenRes, ownChangesRes] = await Promise.all([
      isParent
        ? supabase
            .from("children")
            .select(CHILD_SELECT)
            .eq("parent_id", user.id)
            .order("created_at", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("driver_change_requests")
        .select("*, drivers(name, phone, van, avatar_url, user_id)")
        .eq("parent_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    let driverChangeRows = [...(ownChangesRes.data || [])];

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

    let journeyRows = [];
    let journeysError = null;
    if (isParent && (childrenRes.data || []).length > 0) {
      const { data, error } = await supabase
        .from("journeys")
        .select("*")
        .in(
          "child_id",
          (childrenRes.data || []).map((child) => child.id),
        )
        .order("journey_date", { ascending: false });

      journeyRows = data || [];
      journeysError = error;
    }

    if (childrenRes.error) {
      console.warn("Could not load children:", childrenRes.error.message);
      return;
    }
    if (ownChangesRes.error) console.warn(ownChangesRes.error.message);

    setChildrenList((childrenRes.data || []).map(mapChild));
    setDriverChangeRequests(driverChangeRows.map(mapChangeRequest));
    if (journeysError) {
      console.warn("Could not load journeys:", journeysError.message);
    } else {
      setJourneysList(journeyRows);
    }
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().finally(() => setLoadedFor(userId));
  }, [refresh, userId, today]);

  const childrenList = useMemo(
    () =>
      savedChildren.map((child) => ({
        ...child,
        status: childStatusForDay(child, journeysList, today),
      })),
    [savedChildren, journeysList, today],
  );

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

  const addAbsenceRequest = useCallback(async (request) => {
    const { error } = await supabase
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
        monthly_fee: request.monthlyFee,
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

      const { data, error } = await supabase
        .from("driver_change_requests")
        .update({ status })
        .eq("id", id)
        .select("id");

      if (error || !data?.length) {
        console.warn("Could not update change request:", error?.message);
        refresh();
        throw new Error("Change request not updated");
      }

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
      driverChangeRequests,
      getChildById,
      getChildJourneys,
      updateChildAvatar,
      addAbsenceRequest,
      addDriverChangeRequest,
      getDriverChangeRequests,
      updateDriverChangeRequest,
      refresh,
      loaded,
    }),
    [
      childrenList,
      driverChangeRequests,
      getChildById,
      getChildJourneys,
      updateChildAvatar,
      addAbsenceRequest,
      addDriverChangeRequest,
      getDriverChangeRequests,
      updateDriverChangeRequest,
      refresh,
      loaded,
    ],
  );

  return (
    <ParentContext.Provider value={value}>{children}</ParentContext.Provider>
  );
}
