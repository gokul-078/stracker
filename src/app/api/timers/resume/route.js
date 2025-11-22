import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import TimerSession from '@/models/TimerSession';
import { requireAuth } from '@/lib/session';

export async function POST(request) {
  try {
    const user = await requireAuth();
    const { timerId } = await request.json();

    if (!timerId) {
      return NextResponse.json(
        { error: 'Timer ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const timer = await TimerSession.findOne({
      _id: timerId,
      userId: user.id,
      isActive: true,
    });

    if (!timer) {
      return NextResponse.json(
        { error: 'Active timer not found' },
        { status: 404 }
      );
    }

    if (!timer.isPaused) {
      return NextResponse.json(
        { error: 'Timer is not paused' },
        { status: 400 }
      );
    }

    // Resume timer
    timer.isPaused = false;
    timer.startAt = new Date(); // New start time for calculating next interval
    timer.lastHeartbeatAt = new Date();

    await timer.save();

    return NextResponse.json({
      timer,
      message: 'Timer resumed successfully',
    });
  } catch (error) {
    console.error('Resume timer error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to resume timer' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

