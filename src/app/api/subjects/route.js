import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Subject from '@/models/Subject';
import { requireAuth } from '@/lib/session';

// GET all subjects for the current user
export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    const subjects = await Subject.find({ userId: user.id })
      .sort({ createdAt: -1 });

    return NextResponse.json({ subjects });
  } catch (error) {
    console.error('Get subjects error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch subjects' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

// POST create a new subject
export async function POST(request) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const { title, color, dailyGoalMinutes, icon, description } = body;

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const subject = await Subject.create({
      userId: user.id,
      title,
      color: color || '#3B82F6',
      dailyGoalMinutes: dailyGoalMinutes || 120,
      icon: icon || 'BookOpen',
      description: description || '',
    });

    return NextResponse.json(
      { subject, message: 'Subject created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create subject error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create subject' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

