import { NextResponse } from "next/server";

import {
  checkDatabaseHealth,
  getFoundationConfig,
  hasFoundationSchema,
  openDatabase,
} from "@website-brand/foundation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  let db: ReturnType<typeof openDatabase> | undefined;
  try {
    const config = getFoundationConfig();
    db = openDatabase(config.DATABASE_PATH);

    if (!hasFoundationSchema(db)) {
      return NextResponse.json(
        { status: "unhealthy", reason: "schema-not-migrated" },
        { status: 503 },
      );
    }

    const health = checkDatabaseHealth(db, {
      component: "web",
      checkType: "database",
      requestId: crypto.randomUUID(),
    });

    return NextResponse.json(
      {
        status: health.status,
        component: health.component,
        observedAt: health.observedAt,
      },
      { status: health.status === "healthy" ? 200 : 503 },
    );
  } catch {
    return NextResponse.json({ status: "unhealthy" }, { status: 503 });
  } finally {
    db?.close();
  }
}
