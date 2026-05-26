import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { probeDb, probeRedis, probeS3, probeServices } from "./probe.service";

export async function dbProbeHandler(_req: NextRequest): Promise<Response> {
  const result = await probeDb();
  return NextResponse.json(result, { status: result.success ? 200 : 503 });
}

export async function redisProbeHandler(_req: NextRequest): Promise<Response> {
  const result = await probeRedis();
  return NextResponse.json(result, { status: result.success ? 200 : 503 });
}

export async function s3ProbeHandler(_req: NextRequest): Promise<Response> {
  const result = await probeS3();
  return NextResponse.json(result, { status: result.success ? 200 : 503 });
}

export async function servicesProbeHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await probeServices());
}
