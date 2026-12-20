import { fileTypeFromBuffer } from "file-type";
import { ApiError } from "../lib/api";

export const MAX_FILE_SIZE = 2 * 1024 * 1024;

const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 64 * 1024;

const allowedTypes: Record<
  string,
  { mime: string; detectedExtension: string }
> = {
  ".pdf": {
    mime: "application/pdf",
    detectedExtension: "pdf",
  },
  ".png": {
    mime: "image/png",
    detectedExtension: "png",
  },
  ".jpg": {
    mime: "image/jpeg",
    detectedExtension: "jpg",
  },
  ".jpeg": {
    mime: "image/jpeg",
    detectedExtension: "jpg",
  },
  ".docx": {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    detectedExtension: "docx",
  },
};

export async function readAttachment(request: Request) {
  const contentType = request.headers.get("content-type");

  if (!contentType?.toLowerCase().startsWith("multipart/form-data")) {
    throw new ApiError("Use multipart/form-data", 415);
  }

  const contentLength = Number(
    request.headers.get("content-length"),
  );

  if (contentLength > MAX_REQUEST_SIZE) {
    throw new ApiError("File size exceeds 2 MB", 413);
  }

  if (!request.body) {
    throw new ApiError("File is required", 400);
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];

  let totalSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalSize += value.byteLength;

      if (totalSize > MAX_REQUEST_SIZE) {
        await reader.cancel().catch(() => undefined);

        throw new ApiError("File size exceeds 2 MB", 413);
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  let formData: FormData;

  try {
    const body = new Uint8Array(
      Buffer.concat(chunks, totalSize),
    );

    formData = await new Response(body, {
      headers: {
        "Content-Type": contentType,
      },
    }).formData();
  } catch {
    throw new ApiError("Invalid multipart form data", 400);
  }

  const files = formData.getAll("file");
  const file = files[0];

  if (files.length !== 1 || !file || typeof file === "string") {
    throw new ApiError("Exactly one file is required", 400);
  }

  if (file.size === 0) {
    throw new ApiError("File must not be empty", 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError("File size exceeds 2 MB", 413);
  }

  const originalName = file.name.split(/[\\/]/).pop() ?? "";

  const extension =
    originalName.match(/\.[a-zA-Z0-9]+$/)?.[0].toLowerCase() ?? "";

  const allowed = allowedTypes[extension];

  if (!allowed) {
    throw new ApiError("Unsupported file extension", 400);
  }

  const bytes = new Uint8Array(
    await file.arrayBuffer(),
  );

  const detected = await fileTypeFromBuffer(bytes)
    .catch(() => undefined);

  if (
    !detected ||
    detected.ext !== allowed.detectedExtension ||
    detected.mime !== allowed.mime
  ) {
    throw new ApiError(
      "File content does not match the allowed file type",
      400,
    );
  }

  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    file.type !== allowed.mime
  ) {
    throw new ApiError("Invalid MIME type", 400);
  }

  const safeBase = originalName
    .slice(0, -extension.length)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120) || "attachment";

  return {
    filename: `${safeBase}${extension}`,
    mimeType: allowed.mime,
    size: bytes.byteLength,
    fileData: bytes,
  };
}