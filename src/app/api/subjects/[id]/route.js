import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Subject from "@/models/Subject";
import { requireAuth } from "@/lib/session";

// GET a single subject
export async function GET(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;

    const subject = await Subject.findOne({
      _id: id,
      userId: user.id,
    });

    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    return NextResponse.json({ subject });
  } catch (error) {
    console.error("Get subject error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch subject" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// PUT update a subject
export async function PUT(request, { params }) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    await connectDB();

    const { id } = await params;

    const subject = await Subject.findOne({
      _id: id,
      userId: user.id,
    });

    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    const { title, color, dailyGoalMinutes, icon, description } = body;

    if (title !== undefined) subject.title = title;
    if (color !== undefined) subject.color = color;
    if (dailyGoalMinutes !== undefined)
      subject.dailyGoalMinutes = dailyGoalMinutes;
    if (icon !== undefined) subject.icon = icon;
    if (description !== undefined) subject.description = description;

    await subject.save();

    return NextResponse.json({
      subject,
      message: "Subject updated successfully",
    });
  } catch (error) {
    console.error("Update subject error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update subject" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// DELETE a subject
export async function DELETE(request, { params }) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { id } = await params;

    const subject = await Subject.findOneAndDelete({
      _id: id,
      userId: user.id,
    });

    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Subject deleted successfully",
    });
  } catch (error) {
    console.error("Delete subject error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete subject" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
