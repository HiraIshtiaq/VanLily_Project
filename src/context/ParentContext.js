import { createContext, useCallback, useMemo, useState } from "react";
import { parentChildren } from "../data/mockData";

export const ParentContext = createContext();

export function ParentProvider({ children }) {
  const [childrenList, setChildrenList] = useState(parentChildren);
  const [absenceRequests, setAbsenceRequests] = useState([]);
  const [driverChangeRequests, setDriverChangeRequests] = useState([]);

  const getChildById = useCallback(
    (id) => {
      return childrenList.find((child) => child.id === String(id));
    },
    [childrenList],
  );

  const updateChildStatus = useCallback((id, status) => {
    setChildrenList((previousChildren) =>
      previousChildren.map((child) =>
        child.id === String(id) ? { ...child, status } : child,
      ),
    );
  }, []);

  const addAbsenceRequest = useCallback((request) => {
    setAbsenceRequests((previousRequests) => [
      {
        id: Date.now().toString(),
        ...request,
        status: "Pending",
      },
      ...previousRequests,
    ]);
  }, []);

  const addDriverChangeRequest = useCallback((request) => {
    setDriverChangeRequests((previousRequests) => [
      {
        id: Date.now().toString(),
        ...request,
        status: "Pending",
      },
      ...previousRequests,
    ]);
  }, []);

  const value = useMemo(
    () => ({
      childrenList,
      absenceRequests,
      driverChangeRequests,
      getChildById,
      updateChildStatus,
      addAbsenceRequest,
      addDriverChangeRequest,
    }),
    [
      childrenList,
      absenceRequests,
      driverChangeRequests,
      getChildById,
      updateChildStatus,
      addAbsenceRequest,
      addDriverChangeRequest,
    ],
  );

  return (
    <ParentContext.Provider value={value}>{children}</ParentContext.Provider>
  );
}
