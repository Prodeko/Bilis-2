import { type NextRequest, NextResponse } from "next/server";

import { id as idParser, newSeason } from "@common/types";
import {
  SeasonOverlapError,
  deleteSeason,
  updateSeason,
} from "@server/db/seasons";
import { isAdminRequest } from "@server/utils/adminAuth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: number } },
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ message: "Wrong password" }, { status: 401 });
  }
  const id = idParser.parse(Number(params.id));
  try {
    const deletedSeason = await deleteSeason(id);
    return NextResponse.json(deletedSeason);
  } catch (error) {
    return NextResponse.error();
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: number } },
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ message: "Wrong password" }, { status: 401 });
  }
  const id = idParser.parse(Number(params.id));
  const parsed = newSeason.safeParse(await req.json());
  if (!parsed.success) {
    const message = parsed.error.errors.map((e) => e.message).join(", ");
    return NextResponse.json({ message }, { status: 400 });
  }
  try {
    const updatedSeason = await updateSeason(id, parsed.data);
    return NextResponse.json(updatedSeason);
  } catch (error) {
    if (error instanceof SeasonOverlapError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    return NextResponse.error();
  }
}

export const dynamic = "force-dynamic";
