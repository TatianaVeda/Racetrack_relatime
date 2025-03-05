//frontend/src/components/ProtectedRoute.jsx

import React, { useState, useEffect } from "react";
import PropTypes from "prop-types"; 
import { Navigate } from "react-router-dom";
import AccessKeyPrompt from "./AccessKeyPrompt";

const ProtectedRoute = ({ element: Component, endpoint }) => {
  const storedKey = localStorage.getItem("accessKey") || "";
  console.log("Stored Access Key:", storedKey);
  
  if (!storedKey) {
    return <Navigate to="/access-prompt" replace />;
  }
  const [accessGranted, setAccessGranted] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("accessKey")) {
      setAccessGranted(true);
    }
  }, []);

  if (accessGranted) {
    return React.createElement(Component);
  }

  return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={() => setAccessGranted(true)} />;
};

ProtectedRoute.propTypes = {
  element: PropTypes.elementType.isRequired,
  endpoint: PropTypes.string.isRequired,
};

export default ProtectedRoute;
