export const accessControl = (req, res, next) => {
  // Public routes don't need authentication
  const publicRoutes = [
    '/leader-board',
    '/next-race',
    '/race-countdown',
    '/race-flags'
  ];

  // Allow public routes to pass through
  if (publicRoutes.some(route => req.path.startsWith(route))) {
    return next();
  }
  next();
}; 