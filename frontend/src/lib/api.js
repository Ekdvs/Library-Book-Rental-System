import axios from "axios";
import { getGuestId } from "./guest.js";


const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "";

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  withCredentials: true, 
});

api.interceptors.request.use((config) => {
  config.headers["x-guest-id"] = getGuestId();
  return config;
});


export const unwrap = (res) => res.data.data;

export const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || "Something went wrong";


export function getErrorDetails(err) {
  const d = err?.response?.data?.details;
  if (!Array.isArray(d)) return [];
  return d.map((x) => (typeof x === "string" ? x : x.message));
}

export const coverSrc = (book) =>
  `${API_ORIGIN}${book.coverUrl}?v=${new Date(book.updatedAt).getTime()}`;