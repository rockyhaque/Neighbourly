export const getStoredToken = () => {
  return localStorage.getItem("neighbourly_access_token") || "";
};

export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem("neighbourly_access_token", token);
  } else {
    localStorage.removeItem("neighbourly_access_token");
  }
};

