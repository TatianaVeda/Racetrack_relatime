import React, { useState } from "react";
import PropTypes from "prop-types";
import AccessKeyPrompt from "./AccessKeyPrompt.jsx";
import { 
  getStoredAccessKey, 
  setStoredAccessKey, 
  hasStoredAccessKey 
} from "../auth/authUtils";
const ProtectedRoute = ({ Component, endpoint = "/default-endpoint" }) => {
  const [accessGranted, setAccessGranted] = useState(hasStoredAccessKey());
  const handleAccessGranted = (key) => {
    console.log("Access granted for:", endpoint);
    setStoredAccessKey(key);
    setAccessGranted(true);
  };
  if (!accessGranted) {
    return <AccessKeyPrompt endpoint={endpoint} onAccessGranted={handleAccessGranted} />;
  }
  return <Component />;
};
ProtectedRoute.propTypes = {
  Component: PropTypes.elementType.isRequired,
  endpoint: PropTypes.string
};
export default ProtectedRoute;