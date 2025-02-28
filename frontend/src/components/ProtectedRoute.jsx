import React, { useState } from "react";
import AccessKeyPrompt from "./AccessKeyPrompt";

const ProtectedRoute = ({ element: Component, endpoint }) => {
  const storedKey = localStorage.getItem("accessKey") || "";
  console.log("Stored Access Key:", storedKey);
  
  if (!storedKey) {
    return <Navigate to="/access-prompt" replace />;
  }
  const [accessGranted, setAccessGranted] = useState(!!storedKey);

  if (accessGranted) {
    return <Component />;
  }

  return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={() => setAccessGranted(true)} />;
};

export default ProtectedRoute;
