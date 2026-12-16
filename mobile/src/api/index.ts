// Switch between local demo data (phone, offline) and the real backend API.
// Demo APK: USE_LOCAL_DEMO = true. Backend test (PC/hosting): set false.
import localApi from "./localApi";
import realApi from "./axios";

const USE_LOCAL_DEMO = true;

const api = USE_LOCAL_DEMO ? localApi : realApi;

export { USE_LOCAL_DEMO };
export default api;
