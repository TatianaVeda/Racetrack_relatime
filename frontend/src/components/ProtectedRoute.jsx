import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AccessKeyPrompt from './AccessKeyPrompt';

const ProtectedRoute = ({ element, role }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [socket, setSocket] = useState(null);

  const handleAuthenticated = (authenticatedSocket) => {
    console.log('Authentication successful, rendering protected component');
    setSocket(authenticatedSocket);
    setIsAuthenticated(true);
  };

  // If already authenticated, render the element
  if (isAuthenticated && socket) {
    console.log(`Rendering ${role} interface with socket:`, socket.id);
    // Clone the element and pass the socket as a prop
    const ElementWithSocket = React.cloneElement(element, { socket });
    return ElementWithSocket;
  }

  // Otherwise, show the access key prompt
  return <AccessKeyPrompt role={role} onAuthenticated={handleAuthenticated} />;
};

export default ProtectedRoute; 