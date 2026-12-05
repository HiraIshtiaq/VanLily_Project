import { createContext, useCallback, useMemo, useState } from "react";

export const DriverContext = createContext();

export function DriverProvider({ children }) {
  const [students, setStudents] = useState([]);

  const addStudent = useCallback((student) => {
    setStudents((previousStudents) => {
      const alreadyExists = previousStudents.some(
        (item) => String(item.id) === String(student.id),
      );

      if (alreadyExists) {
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
    (driverId) => students.filter((student) => student.driverId === driverId),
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
