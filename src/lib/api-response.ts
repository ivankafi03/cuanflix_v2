import { NextResponse } from "next/server";

export interface ApiResponseOptions<T = unknown> {
  success: boolean;
  statusCode: number;
  message?: string;
  data?: T;
  error?: unknown;
}

export function createApiResponse<T = unknown>({
  success,
  statusCode,
  message,
  data,
  error,
}: ApiResponseOptions<T>) {
  const responseBody: Record<string, unknown> = {
    success,
    statusCode,
    message: message || (success ? "Success" : "Error"),
    timestamp: new Date().toISOString(),
    meta: {
      developedBy: "CuanFlix Team",
      version: "1.0.0",
    },
  };

  if (success) {
    responseBody.data = data !== undefined ? data : null;
  } else {
    responseBody.error = error !== undefined ? error : "Unknown error occurred";
  }

  return NextResponse.json(responseBody, { status: statusCode });
}

export function sendSuccess<T = unknown>(data: T, message = "Success", statusCode = 200) {
  return createApiResponse<T>({
    success: true,
    statusCode,
    message,
    data,
  });
}

export function sendError(message: string, statusCode = 400, error: unknown = null) {
  return createApiResponse({
    success: false,
    statusCode,
    message,
    error: error || message,
  });
}

export function formatSuccessAction<T = unknown>(data: T, message = "Success", statusCode = 200) {
  return {
    success: true,
    statusCode,
    message,
    data,
    timestamp: new Date().toISOString(),
    meta: {
      developedBy: "CuanFlix Team",
      version: "1.0.0",
    },
  };
}

export function formatErrorAction(message: string, statusCode = 400) {
  return {
    success: false,
    statusCode,
    message,
    error: message,
    timestamp: new Date().toISOString(),
    meta: {
      developedBy: "CuanFlix Team",
      version: "1.0.0",
    },
  };
}
