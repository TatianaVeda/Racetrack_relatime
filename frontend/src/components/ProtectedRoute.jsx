//frontend/src/components/ProtectedRoute.jsx

import React, { useState, useEffect } from "react";
import PropTypes from "prop-types"; 
import { Navigate } from "react-router-dom";
import AccessKeyPrompt from "./AccessKeyPrompt";

const ProtectedRoute = ({ element: Component, endpoint }) => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const [accessGranted, setAccessGranted] = useState(false);

  useEffect(() => {
    const storedKey = localStorage.getItem("accessKey");
    console.log("🔹 Stored Access Key:", storedKey);

    if (storedKey) {
      setAccessKey(storedKey);
      setAccessGranted(true);
    } else {
      console.warn("No stored access key. Redirecting...");
      setAccessGranted(false);
    }
  }, []);

  if (!accessGranted) {
    return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={setAccessGranted} />;
  }

  return <Component />;
};

ProtectedRoute.propTypes = {
  element: PropTypes.elementType.isRequired,
  endpoint: PropTypes.string.isRequired,
};

export default ProtectedRoute;
