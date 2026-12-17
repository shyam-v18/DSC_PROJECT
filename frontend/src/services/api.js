const API_URL = "http://localhost:5000/api";

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
};

export const signupUser = (payload) =>
  apiRequest("/auth/signup", { method: "POST", body: JSON.stringify(payload) });

export const loginUser = (payload) =>
  apiRequest("/auth/login", { method: "POST", body: JSON.stringify(payload) });

export const getMe = () => apiRequest("/auth/me");