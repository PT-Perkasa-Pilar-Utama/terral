import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@terral/shared";

const ACCESS_COOKIE_MAX_AGE = 3600;
const ACCESS_COOKIE_PATH = "/api/v1";
const REFRESH_COOKIE_MAX_AGE = 604800;
const REFRESH_COOKIE_PATH = "/api/v1/auth";
const COOKIE_ATTRIBUTES = "HttpOnly; Secure; SameSite=Strict";

export function accessCookieHeader(token: string): string {
  return `${ACCESS_COOKIE_NAME}=${token}; ${COOKIE_ATTRIBUTES}; Max-Age=${ACCESS_COOKIE_MAX_AGE}; Path=${ACCESS_COOKIE_PATH}`;
}

export function refreshCookieHeader(token: string): string {
  return `${REFRESH_COOKIE_NAME}=${token}; ${COOKIE_ATTRIBUTES}; Max-Age=${REFRESH_COOKIE_MAX_AGE}; Path=${REFRESH_COOKIE_PATH}`;
}

export function clearAccessCookieHeader(): string {
  return `${ACCESS_COOKIE_NAME}=; ${COOKIE_ATTRIBUTES}; Max-Age=0; Path=${ACCESS_COOKIE_PATH}`;
}

export function clearRefreshCookieHeader(): string {
  return `${REFRESH_COOKIE_NAME}=; ${COOKIE_ATTRIBUTES}; Max-Age=0; Path=${REFRESH_COOKIE_PATH}`;
}
