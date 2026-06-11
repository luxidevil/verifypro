import { setAuthTokenGetter } from "@workspace/api-client-react";

// Setup auth token getter for custom fetch
export function setupApi() {
  setAuthTokenGetter(() => {
    return localStorage.getItem("auth_token");
  });
}

export function setToken(token: string) {
  localStorage.setItem("auth_token", token);
}

export function clearToken() {
  localStorage.removeItem("auth_token");
}
