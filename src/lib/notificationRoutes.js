export function notificationRoute({ type, relatedId }, role) {
  const isParent = role === "Parent";

  if ((type === "journey" || type === "arrival") && relatedId) {
    return isParent
      ? `/parent/child/${relatedId}`
      : `/driver/student/${relatedId}`;
  }

  if (
    type === "transport" ||
    type === "request" ||
    type === "driver_change"
  ) {
    return isParent ? "/parent/requests" : "/driver/requests";
  }

  return null;
}

export function homeRoute(role) {
  return role === "Parent" ? "/parent" : "/driver";
}
