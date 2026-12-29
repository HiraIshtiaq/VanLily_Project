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

export const FeeContext = createContext();

function mapFee(row) {
  return {
    id: row.id,
    parentId: row.parent_id,
    childId: row.child_id,
    driverId: row.driver_id,
    childName: row.child_name,
    school: row.school,
    month: row.month,
    amount: row.amount,
    dueDate: row.due_date,
    status: row.status,
    paidDate: row.paid_date,
    driverName: row.driver_name || "",
    driverPhone: row.drivers?.phone || row.driver_phone || "",
    createdAt: row.created_at,
  };
}

export function FeeProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [fees, setFees] = useState([]);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setFees([]);
      return;
    }

    const { data, error } = await supabase
      .from("fees")
      .select("*, drivers(phone)")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Could not load fees:", error.message);
      return;
    }

    setFees((data || []).map(mapFee));
  }, [user?.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const createUnpaidFee = useCallback(async (payment) => {
    const month =
      payment.month ||
      new Date().toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

    const { data, error } = await supabase
      .from("fees")
      .upsert(
        {
          parent_id: payment.parentId || null,
          child_id: payment.childId,
          driver_id: payment.driverId || null,
          child_name: payment.childName || "",
          school: payment.school || "",
          month,
          amount: Number(payment.amount) || 0,
          due_date: payment.dueDate || `10 ${month}`,
          status: "Unpaid",
          paid_date: "",
        },
        { onConflict: "child_id,month" },
      )
      .select("*, drivers(phone)")
      .single();

    if (error) {
      console.warn("Could not create fee:", error.message);
      throw error;
    }

    const mapped = mapFee(data);

    setFees((previous) => {
      const exists = previous.some(
        (fee) => String(fee.id) === String(mapped.id),
      );
      return exists
        ? previous.map((fee) =>
            String(fee.id) === String(mapped.id) ? mapped : fee,
          )
        : [mapped, ...previous];
    });

    return mapped;
  }, []);

  const submitFee = useCallback(
    async (payment) => {
      setFees((previous) =>
        previous.map((fee) =>
          String(fee.childId) === String(payment.childId) &&
          fee.month === payment.month &&
          (fee.status === "Unpaid" || fee.status === "Pending")
            ? { ...fee, status: "Pending Confirmation" }
            : fee,
        ),
      );

      const { data, error } = await supabase
        .from("fees")
        .update({ status: "Pending Confirmation" })
        .eq("child_id", payment.childId)
        .eq("month", payment.month)
        .in("status", ["Unpaid", "Pending"])
        .select("id");

      if (error || !data?.length) {
        console.warn("Could not submit fee:", error?.message);
        refresh();
        return false;
      }
      return true;
    },
    [refresh],
  );

  const confirmFee = useCallback(
    async (feeId) => {
      const paidDate = new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      setFees((previous) =>
        previous.map((fee) =>
          String(fee.id) === String(feeId) &&
          fee.status === "Pending Confirmation"
            ? { ...fee, status: "Paid", paidDate }
            : fee,
        ),
      );

      const { data, error } = await supabase
        .from("fees")
        .update({ status: "Paid", paid_date: paidDate })
        .eq("id", feeId)
        .eq("status", "Pending Confirmation")
        .select("id");

      if (error || !data?.length) {
        console.warn("Could not confirm fee:", error?.message);
        refresh();
        return false;
      }
      return true;
    },
    [refresh],
  );

  const getDriverFees = useCallback(
    (driverPhone) =>
      fees.filter(
        (fee) =>
          String(fee.driverPhone).replace(/\D/g, "") ===
          String(driverPhone).replace(/\D/g, ""),
      ),
    [fees],
  );

  const value = useMemo(
    () => ({
      fees,
      createUnpaidFee,
      submitFee,
      confirmFee,
      getDriverFees,
      refresh,
    }),
    [fees, createUnpaidFee, submitFee, confirmFee, getDriverFees, refresh],
  );

  return <FeeContext.Provider value={value}>{children}</FeeContext.Provider>;
}
