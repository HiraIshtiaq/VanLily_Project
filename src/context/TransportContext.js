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

export const TransportContext = createContext();

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function mapRequest(row) {
  const driver = row.drivers || null;

  return {
    id: row.id,
    parentId: row.parent_id,
    driverId: row.driver_id,
    driverName: driver?.name || "",
    driverPhone: driver?.phone || "",
    van: driver?.van || "",
    childId: row.child_id || "",
    isNewChild: !row.child_id,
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
    monthlyFee: row.monthly_fee,
    pickupTime: row.pickup_time,
    dropTime: row.drop_time,
    status: row.status,
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleDateString()
      : "",
  };
}

export function TransportProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [joinRequests, setJoinRequests] = useState([]);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setJoinRequests([]);
      return;
    }

    let query = supabase
      .from("transport_requests")
      .select("*, drivers(name, phone, van)")
      .order("created_at", { ascending: false });

    if (user.role === "Parent") {
      query = query.eq("parent_id", user.id);
    } else if (user.role === "Driver") {
      const { data: myDrivers } = await supabase
        .from("drivers")
        .select("id")
        .eq("user_id", user.id);

      const driverIds = (myDrivers || []).map((d) => d.id);

      if (driverIds.length === 0) {
        setJoinRequests([]);
        return;
      }

      query = query.in("driver_id", driverIds);
    } else {
      setJoinRequests([]);
      return;
    }

    const { data, error } = await query;

    if (error) {
      console.warn("Could not load transport requests:", error.message);
      setJoinRequests([]);
      return;
    }

    setJoinRequests((data || []).map(mapRequest));
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const addJoinRequest = useCallback(async (request) => {
    const childId = isUuid(request.childId) ? request.childId : null;

    const { data, error } = await supabase
      .from("transport_requests")
      .insert({
        parent_id: user?.id,
        driver_id: request.driverId,
        child_id: childId,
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
        monthly_fee: Number(request.monthlyFee) || 0,
        pickup_time: request.pickupTime || "",
        drop_time: request.dropTime || "",
        status: "Pending",
      })
      .select("*, drivers(name, phone, van, user_id)")
      .single();

    if (error) {
      console.warn("Could not save transport request:", error.message);
      throw error;
    }

    setJoinRequests((previous) => [mapRequest(data), ...previous]);

    // Let the driver know a new request is waiting (in-app + push via
    // the notifications trigger).
    const driverUserId = data?.drivers?.user_id;
    if (driverUserId) {
      await supabase.from("notifications").insert({
        recipient_id: driverUserId,
        recipient_role: "driver",
        title: "New Transport Request",
        message: `${data.parent_name || "A parent"} requested transport for ${data.child_name || "a child"} (${data.school || "school not specified"}).`,
        type: "transport",
        related_id: String(data.id),
        is_read: false,
      });
    }
  }, [user?.id]);

  const updateJoinRequest = useCallback(
    async (id, status) => {
      const request = joinRequests.find(
        (item) => String(item.id) === String(id),
      );

      setJoinRequests((previous) =>
        previous.map((item) =>
          String(item.id) === String(id) ? { ...item, status } : item,
        ),
      );

      const { error } = await supabase
        .from("transport_requests")
        .update({ status })
        .eq("id", id);

      if (error) {
        console.warn("Could not update transport request:", error.message);
        return;
      }

      // Tell the parent when the driver accepts or rejects (in-app +
      // push via the notifications trigger).
      if (
        request?.parentId &&
        (status === "Accepted" || status === "Rejected")
      ) {
        const verb = status === "Accepted" ? "accepted" : "rejected";
        await supabase.from("notifications").insert({
          recipient_id: request.parentId,
          recipient_role: "parent",
          title: `Request ${status}`,
          message: `${request.driverName || "The driver"} ${verb} the transport request for ${request.childName || "your child"}.`,
          type: "transport",
          related_id: String(id),
          is_read: false,
        });
      }
    },
    [joinRequests],
  );

  const getDriverRequests = useCallback(
    (driverId) =>
      joinRequests.filter(
        (request) => String(request.driverId) === String(driverId),
      ),
    [joinRequests],
  );

  // Requests are already scoped by RLS + the role-based fetch above,
  // so the parent's email argument is no longer needed.
  const getParentRequests = useCallback(() => joinRequests, [joinRequests]);

  const value = useMemo(
    () => ({
      joinRequests,
      addJoinRequest,
      updateJoinRequest,
      getDriverRequests,
      getParentRequests,
      refresh,
    }),
    [
      joinRequests,
      addJoinRequest,
      updateJoinRequest,
      getDriverRequests,
      getParentRequests,
      refresh,
    ],
  );

  return (
    <TransportContext.Provider value={value}>
      {children}
    </TransportContext.Provider>
  );
}
