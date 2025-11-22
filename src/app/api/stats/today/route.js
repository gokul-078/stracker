import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import DailyStats from '@/models/DailyStats';
import Subject from '@/models/Subject';
import { requireAuth } from '@/lib/session';
import { format } from 'date-fns';

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();

    const today = format(new Date(), 'yyyy-MM-dd');

    const stats = await DailyStats.findOne({
      userId: user.id,
      date: today,
    });

    if (!stats) {
      return NextResponse.json({
        totalSeconds: 0,
        subjects: [],
      });
    }

    // Fetch subject details
    const subjectIds = stats.subjectTotals.map(st => st.subjectId);
    const subjects = await Subject.find({ _id: { $in: subjectIds } });

    const subjectMap = {};
    subjects.forEach(subject => {
      subjectMap[subject._id.toString()] = subject;
    });

    const enrichedSubjects = stats.subjectTotals.map(st => {
      const subject = subjectMap[st.subjectId.toString()];
      return {
        subjectId: st.subjectId,
        title: subject?.title || 'Unknown',
        color: subject?.color || '#3B82F6',
        totalSeconds: st.totalSeconds,
      };
    }).sort((a, b) => b.totalSeconds - a.totalSeconds);

    return NextResponse.json({
      totalSeconds: stats.dayTotalSeconds,
      subjects: enrichedSubjects,
    });
  } catch (error) {
    console.error('Today stats error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch today stats' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

