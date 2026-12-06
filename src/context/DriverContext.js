import { createContext, useCallback, useMemo, useState } from "react";
import { availableDrivers } from "../data/drivers";
import { parentChildren } from "../data/mockData";

export const DriverContext = createContext();

export function DriverProvider({ children }) {
  const [students, setStudents] = useState(() =>
    parentChildren.map((child) => {
      const driver = availableDrivers.find(
        (item) => item.phone === child.phone || item.name === child.driver,
      );

      return {
        ...child,
        driverId: driver?.id || "",
        driverName: driver?.name || child.driver,
        driverPhone: driver?.phone || child.phone,
        van: driver?.van || child.van,
      };
    }),
  );

  const addStudent = useCallback((student) => {
    setStudents((previousStudents) => {
      const exists = previousStudents.some(
        (item) => String(item.id) === String(student.id),
      );

      if (exists) {
        return previousStudents.map((item) =>
          String(item.id) === String(student.id)
            ? { ...item, ...student }
            : item,
        );
      }

      return [...previousStudents, student];
    });
  }, []);

  const removeStudent = useCallback((studentId) => {
    setStudents((previousStudents) =>
      previousStudents.filter(
        (student) => String(student.id) !== String(studentId),
      ),
    );
  }, []);

  const getDriverStudents = useCallback(
    (driverId) =>
      students.filter(
        (student) => String(student.driverId) === String(driverId),
      ),
    [students],
  );

  const value = useMemo(
    () => ({
      students,
      addStudent,
      removeStudent,
      getDriverStudents,
    }),
    [students, addStudent, removeStudent, getDriverStudents],
  );

  return (
    <DriverContext.Provider value={value}>{children}</DriverContext.Provider>
  );
}
