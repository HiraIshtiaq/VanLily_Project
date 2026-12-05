import { createContext, useCallback, useMemo, useState } from "react";
import { parentChildren } from "../data/mockData";

export const ParentContext = createContext();

export function ParentProvider({ children }) {
  const [childrenList, setChildrenList] = useState(parentChildren);
  const [absenceRequests, setAbsenceRequests] = useState([]);
  const [driverChangeRequests, setDriverChangeRequests] = useState([]);

  const getChildById = useCallback(
    (id) => childrenList.find((child) => String(child.id) === String(id)),
    [childrenList],
  );

  const updateChildStatus = useCallback((id, status) => {
    setChildrenList((previousChildren) =>
      previousChildren.map((child) =>
        String(child.id) === String(id) ? { ...child, status } : child,
      ),
    );
  }, []);

  const addChild = useCallback((child) => {
    setChildrenList((previousChildren) => {
      const alreadyExists = previousChildren.some(
        (item) => String(item.id) === String(child.id),
      );

      if (alreadyExists) {
        return previousChildren.map((item) =>
          String(item.id) === String(child.id) ? { ...item, ...child } : item,
        );
      }

      return [...previousChildren, child];
    });
  }, []);

  const addAbsenceRequest = useCallback((request) => {
    setAbsenceRequests((previousRequests) => [
      { id: Date.now().toString(), ...request, status: "Pending" },
      ...previousRequests,
    ]);
  }, []);

  const addDriverChangeRequest = useCallback((request) => {
    setDriverChangeRequests((previousRequests) => [
      { id: Date.now().toString(), ...request, status: "Pending" },
      ...previousRequests,
    ]);
  }, []);

  const getDriverChangeRequests = useCallback(
    (driverId) =>
      driverChangeRequests.filter(
        (request) => request.newDriverId === driverId,
      ),
    [driverChangeRequests],
  );

  const updateDriverChangeRequest = useCallback((id, status) => {
    setDriverChangeRequests((previousRequests) =>
      previousRequests.map((request) =>
        String(request.id) === String(id) ? { ...request, status } : request,
      ),
    );
  }, []);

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
    ],
  );

  return (
    <ParentContext.Provider value={value}>{children}</ParentContext.Provider>
  );
}
