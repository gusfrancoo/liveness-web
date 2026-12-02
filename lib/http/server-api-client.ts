import "server-only";

import axios from "axios";

export const serverApiClient = axios.create({
  baseURL: process.env.JAVA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081/api/v1",
  timeout: 15_000,
  maxRedirects: 0,
  headers: { Accept: "application/json" },
});
