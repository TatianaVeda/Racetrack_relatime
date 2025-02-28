module.exports = {
  settings: {
    react: {
      version: "detect",
    },
  },
  rules: {
    "react/react-in-jsx-scope": "off", // React 17+ does not need `import React`
    "no-undef": "off", // Ignore 'process is not defined' errors
  },
};
