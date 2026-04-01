const swaggerJsdoc = require("swagger-jsdoc");
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Finance Dashboard API",
      version: "1.0.0",
      description: "Backend API for a finance dashboard system with role-based access control",
    },
    servers: [{ url: "http://localhost:3000" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Auth",      description: "Register and login" },
      { name: "Users",     description: "User management - Admin only" },
      { name: "Records",   description: "Financial records management" },
      { name: "Dashboard", description: "Summary and analytics APIs" },
    ],
    paths: {
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "email", "password"],
                  properties: {
                    name:     { type: "string",  example: "John Doe" },
                    email:    { type: "string",  example: "john@example.com" },
                    password: { type: "string",  example: "123456" },
                    role:     { type: "string",  enum: ["viewer","analyst","admin"], example: "viewer" },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: "User registered successfully" },
            400: { description: "Validation error" },
            409: { description: "Email already registered" },
          },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and get JWT token",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email:    { type: "string", example: "admin@test.com" },
                    password: { type: "string", example: "123456" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Login successful, returns JWT token" },
            401: { description: "Invalid credentials" },
            403: { description: "Account is inactive" },
          },
        },
      },
      "/api/users": {
        get: {
          tags: ["Users"],
          summary: "Get all users - Admin only",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "List of all users" },
            401: { description: "Not authenticated" },
            403: { description: "Not authorized" },
          },
        },
      },
      "/api/users/me": {
        get: {
          tags: ["Users"],
          summary: "Get current logged in user profile",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Current user profile" },
            401: { description: "Not authenticated" },
          },
        },
      },
      "/api/users/{id}": {
        get: {
          tags: ["Users"],
          summary: "Get user by ID - Admin only",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 }],
          responses: {
            200: { description: "User details" },
            404: { description: "User not found" },
          },
        },
        patch: {
          tags: ["Users"],
          summary: "Update user role or status - Admin only",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 }],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name:   { type: "string", example: "New Name" },
                    role:   { type: "string", enum: ["viewer","analyst","admin"] },
                    status: { type: "string", enum: ["active","inactive"] },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "User updated" },
            400: { description: "Validation error" },
            404: { description: "User not found" },
          },
        },
      },
      "/api/records": {
        get: {
          tags: ["Records"],
          summary: "Get all financial records with optional filters",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "type",     in: "query", schema: { type: "string", enum: ["income","expense"] } },
            { name: "category", in: "query", schema: { type: "string", example: "Salary" } },
            { name: "from",     in: "query", schema: { type: "string", example: "2024-01-01" } },
            { name: "to",       in: "query", schema: { type: "string", example: "2024-12-31" } },
            { name: "page",     in: "query", schema: { type: "integer", example: 1 } },
            { name: "limit",    in: "query", schema: { type: "integer", example: 10 } },
          ],
          responses: {
            200: { description: "Paginated list of records" },
            401: { description: "Not authenticated" },
          },
        },
        post: {
          tags: ["Records"],
          summary: "Create a financial record - Analyst and Admin only",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["amount","type","category","date"],
                  properties: {
                    amount:   { type: "number",  example: 5000 },
                    type:     { type: "string",  enum: ["income","expense"] },
                    category: { type: "string",  example: "Salary" },
                    date:     { type: "string",  example: "2024-01-15" },
                    notes:    { type: "string",  example: "January salary" },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: "Record created" },
            400: { description: "Validation error" },
            403: { description: "Access denied" },
          },
        },
      },
      "/api/records/{id}": {
        get: {
          tags: ["Records"],
          summary: "Get a single record by ID",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 }],
          responses: {
            200: { description: "Record details" },
            404: { description: "Record not found" },
          },
        },
        put: {
          tags: ["Records"],
          summary: "Update a record - Analyst and Admin only",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["amount","type","category","date"],
                  properties: {
                    amount:   { type: "number", example: 5500 },
                    type:     { type: "string", enum: ["income","expense"] },
                    category: { type: "string", example: "Salary" },
                    date:     { type: "string", example: "2024-01-15" },
                    notes:    { type: "string", example: "Updated notes" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Record updated" },
            400: { description: "Validation error" },
            404: { description: "Record not found" },
          },
        },
        delete: {
          tags: ["Records"],
          summary: "Soft delete a record - Admin only",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 }],
          responses: {
            200: { description: "Record deleted" },
            404: { description: "Record not found" },
          },
        },
      },
      "/api/dashboard/summary": {
        get: {
          tags: ["Dashboard"],
          summary: "Get financial summary - income, expenses, balance, categories, recent activity",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Dashboard summary data" },
            401: { description: "Not authenticated" },
          },
        },
      },
      "/api/dashboard/monthly-trends": {
        get: {
          tags: ["Dashboard"],
          summary: "Get monthly income and expense trends",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Monthly trends data" },
            401: { description: "Not authenticated" },
          },
        },
      },
      "/api/dashboard/weekly-trends": {
        get: {
          tags: ["Dashboard"],
          summary: "Get weekly income and expense trends",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Weekly trends data" },
            401: { description: "Not authenticated" },
          },
        },
      },
    },
  },
  apis: [],
};
const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
