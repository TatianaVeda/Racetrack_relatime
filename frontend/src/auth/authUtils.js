/**
 * Authentication utility functions for the Racetrack application
 * 
 * This file centralizes all authentication-related functionality,
 * making it easier to modify how authentication works in the future.
 */

// Constants
const ACCESS_KEY_STORAGE_KEY = 'accessKey';

/**
 * Get the stored access key from browser storage
 * @returns {string} The stored access key or empty string if not found
 */
export const getStoredAccessKey = () => {
  return localStorage.getItem(ACCESS_KEY_STORAGE_KEY) || '';
};

/**
 * Store the access key in browser storage
 * @param {string} key The access key to store
 */
export const setStoredAccessKey = (key) => {
  localStorage.setItem(ACCESS_KEY_STORAGE_KEY, key);
};

/**
 * Clear the stored access key
 */
export const clearStoredAccessKey = () => {
  localStorage.removeItem(ACCESS_KEY_STORAGE_KEY);
};

/**
 * Check if user has a stored access key
 * @returns {boolean} Whether the user has an access key stored
 */
export const hasStoredAccessKey = () => {
  return !!getStoredAccessKey();
};
