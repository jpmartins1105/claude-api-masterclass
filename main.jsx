import React from "react";
import { createRoot } from "react-dom/client";
// Troque esta linha para alternar entre os simulados:
import App from "./simulado_ccd_foundations.jsx";
// import App from "./simulado_ccd_focus3.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
