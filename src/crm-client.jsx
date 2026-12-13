"use client";

import { useEffect, useRef } from "react";
import { startApp } from "./app.js";

export default function CrmClient() {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return undefined;
    return startApp(mountRef.current);
  }, []);

  return <div ref={mountRef} id="crm-app" />;
}
