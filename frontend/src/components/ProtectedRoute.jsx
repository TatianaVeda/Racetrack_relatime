//frontend/src/components/ProtectedRoute.jsx

import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
//import { Navigate } from "react-router-dom";
import AccessKeyPrompt from "./AccessKeyPrompt.jsx";

const ProtectedRoute = ({ Component, endpoint = "/default-endpoint" }) => {
  const [accessKey, setAccessKey] = useState(localStorage.getItem("accessKey") || "");
  const [accessGranted, setAccessGranted] = useState(!!accessKey);

  useEffect(() => {
    const storedKey = localStorage.getItem("accessKey");
    console.log("🔹 Checking Stored Access Key:", storedKey);

    if (storedKey) {
      setAccessKey(storedKey);
      setAccessGranted(true);
    } else {
      setAccessGranted(false);
    }
  }, []);

  const handleAccessGranted = (key) => {
    console.log("Access Granted with Key:", key);
    localStorage.setItem("accessKey", key);
    setAccessKey(key);
    setAccessGranted(true);
  };

  if (!accessGranted) {
    return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={handleAccessGranted} />;
  }

  return Component ? <Component /> : null;

};

ProtectedRoute.propTypes = {
  element: PropTypes.elementType.isRequired,
  endpoint: PropTypes.string.isRequired,
};

export default ProtectedRoute;