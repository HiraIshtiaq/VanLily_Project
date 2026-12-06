import { createContext, useCallback, useMemo, useState } from "react";
import { availableDrivers } from "../data/drivers";
import { parentFees } from "../data/fees";
import { parentChildren } from "../data/mockData";

const currentMonth = () =>
  new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

const initialFees = parentFees.map((fee) => {
  const child = parentChildren.find(
    (item) => String(item.id) === String(fee.childId),
  );

  const driver = availableDrivers.find(
    (item) => item.name === child?.driver || item.phone === child?.phone,
  );

  return {
    ...fee,
    driverName: driver?.name || child?.driver || fee.driverName || "",
    driverPhone: driver?.phone || fee.driverPhone || child?.phone || "",
    status: fee.status === "Pending" ? "Unpaid" : fee.status,
  };
});

export const FeeContext = createContext();

export function FeeProvider({ children }) {
  const [fees, setFees] = useState(initialFees);

  const createUnpaidFee = useCallback((payment) => {
    setFees((previousFees) => {
      const month = payment.month || currentMonth();

      const existingFee = previousFees.find(
        (fee) =>
          String(fee.childId) === String(payment.childId) &&
          fee.month === month,
      );

      if (
        existingFee?.status === "Paid" ||
        existingFee?.status === "Pending Confirmation"
      ) {
        return previousFees;
      }

      const newFee = {
        ...payment,
        id: existingFee ? existingFee.id : Date.now().toString(),
        month,
        status: "Unpaid",
        paidDate: "",
      };

      if (existingFee) {
        return previousFees.map((fee) =>
          String(fee.id) === String(existingFee.id) ? newFee : fee,
        );
      }

      return [newFee, ...previousFees];
    });
  }, []);

  const submitFee = useCallback((payment) => {
    setFees((previousFees) =>
      previousFees.map((fee) =>
        String(fee.childId) === String(payment.childId) &&
        fee.month === payment.month &&
        (fee.status === "Unpaid" || fee.status === "Pending")
          ? { ...fee, status: "Pending Confirmation" }
          : fee,
      ),
    );
  }, []);

  const confirmFee = useCallback((feeId) => {
    const paidDate = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    setFees((previousFees) =>
      previousFees.map((fee) =>
        String(fee.id) === String(feeId) &&
        fee.status === "Pending Confirmation"
          ? { ...fee, status: "Paid", paidDate }
          : fee,
      ),
    );
  }, []);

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
    }),
    [fees, createUnpaidFee, submitFee, confirmFee, getDriverFees],
  );

  return <FeeContext.Provider value={value}>{children}</FeeContext.Provider>;
}
