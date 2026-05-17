import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";
import "./carex-theme.css";
import "./crm-carex-bridge.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
