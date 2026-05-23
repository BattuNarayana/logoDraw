# LogoDraw API Contract

This document defines the backend boundary that the current local prototype is already shaped around.

## Create upload session

```http
POST /api/uploads
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "fileName": "logo.png",
  "contentType": "image/png",
  "sizeBytes": 842120
}
```

Response:

```json
{
  "uploadId": "upl_123",
  "objectKey": "uploads/user_1/upl_123/logo.png",
  "uploadUrl": "https://object-storage.example/presigned-url"
}
```

## Create drawing job

```http
POST /api/drawing-jobs
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "projectId": "prj_123",
  "uploadId": "upl_123",
  "parameters": {
    "mode": "line_art",
    "detail": 42,
    "penWidth": 2,
    "speed": 420,
    "message": "Happy Birthday Narayana"
  }
}
```

Response:

```json
{
  "jobId": "job_123",
  "status": "PENDING",
  "currentStage": "preprocess"
}
```

## Get job status

```http
GET /api/drawing-jobs/{jobId}
Authorization: Bearer <jwt>
```

Response:

```json
{
  "jobId": "job_123",
  "status": "COMPLETE",
  "currentStage": "render",
  "bundleUrl": "https://cdn.example/bundles/job_123.ldraw.json",
  "metrics": {
    "paths": 420,
    "instructions": 3510,
    "penTravel": 21482
  }
}
```

## Create export

```http
POST /api/exports
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "jobId": "job_123",
  "format": "mp4",
  "settings": {
    "width": 1920,
    "height": 1080,
    "fps": 60,
    "durationSeconds": 12
  }
}
```

Response:

```json
{
  "exportId": "exp_123",
  "status": "QUEUED"
}
```

## Worker stage contract

Each stage reads immutable artifacts, writes a new artifact, and advances job state:

```text
preprocess -> vectorize -> simplify -> optimize -> compile -> complete
```

All workers must be idempotent and keyed by:

```text
job_id + stage_name + parameter_hash + input_artifact_hash
```
