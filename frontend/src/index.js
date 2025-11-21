import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import axios from "axios";

// Detect environment and set API base URL
const getApiBaseURL = () => {
  const hostname = window.location.hostname;

  // If accessing via network IP (mobile/iPad)
  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    return `http://${hostname}:3500`;
  }

  // If accessing locally
  return "http://localhost:3500";
};

axios.defaults.baseURL = getApiBaseURL();
console.log("API Base URL:", axios.defaults.baseURL);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
