import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { probeDb, probeRedis, probeS3, probeServices } from "./probe.service";

export function dbProbeHandler(_req: NextRequest): Response {
  return NextResponse.json(probeDb());
}
export function redisProbeHandler(_req: NextRequest): Response {
  return NextResponse.json(probeRedis());
}
export function s3ProbeHandler(_req: NextRequest): Response {
  return NextResponse.json(probeS3());
}
export function servicesProbeHandler(_req: NextRequest): Response {
  return NextResponse.json(probeServices());
}
