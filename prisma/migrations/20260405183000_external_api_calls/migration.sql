CREATE TABLE "external_api_calls" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "keyLabel" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_api_calls_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "external_api_calls_provider_keyLabel_createdAt_idx"
ON "external_api_calls"("provider", "keyLabel", "createdAt");

CREATE INDEX "external_api_calls_createdAt_idx"
ON "external_api_calls"("createdAt");

CREATE INDEX "external_api_calls_operation_createdAt_idx"
ON "external_api_calls"("operation", "createdAt");
