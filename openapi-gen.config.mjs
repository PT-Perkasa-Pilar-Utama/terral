// next-openapi-gen config. Scans JSDoc on `src/app/api/v1/**/route.ts`
// (and the Zod schemas they reference) and emits `public/openapi.json`.
// `next.openapi.json` (the old name) is deprecated; this file replaces it.

export default {
  openapi: "3.0.0",
  info: {
    title: "Terral API",
    version: "1.0.0",
    description:
      "REST API for Terral (Surat Perintah Kerja management at PT Bangun Djaya Sentosa).",
  },
  servers: [
    {
      url: "http://localhost:3000/api",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  defaultResponseSet: "common",
  responseSets: {
    common: ["400", "500"],
    auth: ["400", "401", "403", "500"],
    public: ["400", "500"],
  },
  errorConfig: {
    template: {
      type: "object",
      properties: {
        error: { type: "string", example: "{{ERROR_MESSAGE}}" },
        code: { type: "string", example: "{{ERROR_CODE}}" },
      },
    },
    codes: {
      "400": {
        description: "Bad Request",
        variables: { ERROR_MESSAGE: "Invalid request parameters", ERROR_CODE: "BAD_REQUEST" },
      },
      "401": {
        description: "Unauthorized",
        variables: { ERROR_MESSAGE: "Authentication required", ERROR_CODE: "UNAUTHORIZED" },
      },
      "403": {
        description: "Forbidden",
        variables: { ERROR_MESSAGE: "Access denied", ERROR_CODE: "FORBIDDEN" },
      },
      "404": {
        description: "Not Found",
        variables: { ERROR_MESSAGE: "Resource not found", ERROR_CODE: "NOT_FOUND" },
      },
      "409": {
        description: "Conflict",
        variables: { ERROR_MESSAGE: "Resource already exists", ERROR_CODE: "CONFLICT" },
      },
      "500": {
        description: "Internal Server Error",
        variables: { ERROR_MESSAGE: "An unexpected error occurred", ERROR_CODE: "INTERNAL_ERROR" },
      },
    },
  },
  schemaType: "zod",
  schemaFiles: [],
  docsUrl: "api/v1/docs",
  ui: "scalar",
  outputFile: "openapi.json",
  outputDir: "./public",
  diagnostics: { enabled: true },
  ignoreRoutes: [],
  debug: false,
  apiDir: "./src/app/api",
  routerType: "app",
  schemaDir: "./src",
  framework: { kind: "nextjs", router: "app" },
  next: {},
  includeOpenApiRoutes: false,
};
