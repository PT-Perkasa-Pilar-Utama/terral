import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { probeDb, probeRedis, probeS3, probeServices } from "./probe.service";

export async function dbProbeHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await probeDb());
}
export async function redisProbeHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await probeRedis());
}
export async function s3ProbeHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await probeS3());
}
export async function servicesProbeHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await probeServices());
}
