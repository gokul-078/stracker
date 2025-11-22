import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { requireAuth } from '@/lib/session';

export async function PATCH(request) {
  try {
    const user = await requireAuth();
    const { theme } = await request.json();

    if (!['light', 'dark'].includes(theme)) {
      return NextResponse.json(
        { error: 'Invalid theme value' },
        { status: 400 }
      );
    }

    await connectDB();

    await User.findByIdAndUpdate(user.id, { theme });

    return NextResponse.json({ success: true, theme });
  } catch (error) {
    console.error('Theme update error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update theme' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

