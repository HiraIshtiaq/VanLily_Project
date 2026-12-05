import { createContext, useCallback, useMemo, useState } from "react";

export const TransportContext = createContext();

export function TransportProvider({ children }) {
  const [joinRequests, setJoinRequests] = useState([]);

  const addJoinRequest = useCallback((request) => {
    setJoinRequests((previousRequests) => [
      {
        id: Date.now().toString(),
        ...request,
        status: "Pending",
        createdAt: new Date().toLocaleDateString(),
      },
      ...previousRequests,
    ]);
  }, []);

  const updateJoinRequest = useCallback((id, status) => {
    setJoinRequests((previousRequests) =>
      previousRequests.map((request) =>
        request.id === String(id) ? { ...request, status } : request,
      ),
    );
  }, []);

  const getDriverRequests = useCallback(
    (driverId) =>
      joinRequests.filter((request) => request.driverId === driverId),
    [joinRequests],
  );

  const getParentRequests = useCallback(
    (parentEmail) =>
      joinRequests.filter((request) => request.parentEmail === parentEmail),
    [joinRequests],
  );

  const value = useMemo(
    () => ({
      joinRequests,
      addJoinRequest,
      updateJoinRequest,
      getDriverRequests,
      getParentRequests,
    }),
    [
      joinRequests,
      addJoinRequest,
      updateJoinRequest,
      getDriverRequests,
      getParentRequests,
    ],
  );

  return (
    <TransportContext.Provider value={value}>
      {children}
    </TransportContext.Provider>
  );
}
