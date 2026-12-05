# Atelier API contract guidelines

This is the repository format for new REST endpoints. The static prototype uses browser storage today. The [OpenAPI example](project-revisions.openapi.yaml) is a contract template for the future Spring Boot service.

## Endpoint and payload format

- Version the HTTP surface at `/api/v1`. Use plural, lowercase resource paths and opaque IDs. Use `GET /api/v1/projects/{projectId}` to read a project, `PATCH` on the same resource to edit it, and `GET /api/v1/render-jobs/{jobId}` to inspect a job.
- Use camelCase JSON, UUIDs for resource IDs, and UTC RFC 3339 timestamps. Include units in field names where ambiguity is possible, such as `widthMm` and `rotationDeg`. Represent API version, garment schema version, immutable template version and project revision separately.
- Return a resource directly for successful reads and mutations. Paginated collections return `{ "items": [], "nextCursor": null }`. Use `limit` with a documented maximum and an opaque `cursor` tied to the filter and sort. Use deterministic ordering with a stable tie-breaker.
- Define optional fields, nullability, limits and enums in OpenAPI. For edit commands, distinguish an absent field from an explicit reset or removal. Reject unsupported command fields. Keep published response contracts backward compatible and record any breaking changes, migrations and deprecations.
- Use HTTPS and an authenticated session or a validated OIDC access token for private resources. The example shows a bearer-token contract. Derive tenant and role from validated identity and permissions, and authorize the resource on every request. A workspace ID from the browser is input, never authority.

## Response conventions

| Status | Use |
| --- | --- |
| `200 OK` | Read or committed edit. Return the latest project and its strong `ETag`. |
| `201 Created` | A resource was created. Set `Location` and return the representation when the client needs it. |
| `202 Accepted` | An asynchronous job was accepted. Set `Location` to its status resource. |
| `204 No Content` | A successful operation with no response body. |
| `400 Bad Request` | Malformed JSON, query parameters, an invalid cursor or a malformed header. |
| `401 Unauthorized` | Authentication missing or invalid. Include the authentication challenge when appropriate. |
| `403 Forbidden` | An authenticated caller lacks a permission that may be disclosed. |
| `404 Not Found` | Resource is absent or outside the caller's permitted workspace. |
| `409 Conflict` | Domain state conflict or reuse of an idempotency key with a different request. |
| `412 Precondition Failed` | A strong `If-Match` revision is stale. Preserve the client's unsaved edit. |
| `422 Unprocessable Content` | The typed request parses but fails semantic validation, such as an out-of-bounds pocket. |
| `428 Precondition Required` | An edit omitted the required `If-Match` header. |
| `429 Too Many Requests` | A rate or quota limit was reached. Include `Retry-After` when known. |

Use RFC 9457 `application/problem+json` for errors. Include `type`, `title`, `status`, `code` and `requestId`, plus safe `detail` when helpful. Use stable lowercase machine codes and JSON Pointer field paths. Use localized messages in the client as needed. Keep stack traces, credentials, raw garment data and body measurements out of error responses and operational logs.

```json
{
  "type": "https://atelier.example/problems/invalid-garment-edit",
  "title": "Invalid garment edit",
  "status": 422,
  "code": "invalid_garment_edit",
  "requestId": "req_example_01",
  "errors": [
    {
      "pointer": "/value/widthMm",
      "code": "out_of_range",
      "message": "Pocket width exceeds the selected panel."
    }
  ]
}
```

## Revisions and jobs

1. Read a project and retain its strong opaque `ETag`, including quotes. Send that value as `If-Match` with the edit. Validate the command, its permissions and the current revision under a single transaction. Save the immutable revision and update the project head atomically. Return the new ETag. For `412`, refetch and offer a deliberate reapply or save-copy path.
2. For retriable create or job-submission routes, define an `Idempotency-Key` header in OpenAPI. Scope it to workspace, caller and operation, and associate it with a request hash and result. Replay identical requests, return `409` for a different payload using the same key, and publish retention. Retries must not enqueue a second job.
3. Use immutable job inputs and expose `queued`, `running`, `succeeded`, `failed` and `canceled`. Return `202` once the request is durably accepted. Use short-lived asset URLs issued after authorization and avoid logging them.

## Format for a feature review

Every endpoint change should include an OpenAPI 3.1 operation with an `operationId`, summary, security, request and response schemas, status codes, relevant headers and examples using synthetic data. Update Spring request/response DTOs and contract tests with the spec. Include access isolation, invalid input, stale revisions and retry coverage where applicable. Document the rollout and compatibility behavior. Serve private representations using `Cache-Control: private, no-store` unless an approved design provides a scoped alternative.

## Standards

- [OpenAPI Specification 3.1](https://spec.openapis.org/oas/)
- [RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)
- [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html)
