import React, { useState } from "react";
import AccessKeyPrompt from "./AccessKeyPrompt";

const ProtectedRoute = ({ element: Component, endpoint }) => {
  const storedKey = localStorage.getItem("accessKey"); // Retrieve stored key
  const [accessGranted, setAccessGranted] = useState(!!storedKey);

  if (accessGranted) {
    return <Component />;
  }

  return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={() => setAccessGranted(true)} />;
};

export default ProtectedRoute;
