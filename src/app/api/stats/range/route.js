import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import DailyStats from '@/models/DailyStats';
import Subject from '@/models/Subject';
import { requireAuth } from '@/lib/session';
import { format, subDays } from 'date-fns';

export async function GET(request) {
  try {
    const user = await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');

    // Calculate date range
    const endDate = new Date();
    const startDate = subDays(endDate, days - 1);

    // Generate array of dates in YYYY-MM-DD format
    const dateArray = [];
    for (let i = 0; i < days; i++) {
      const date = subDays(endDate, days - 1 - i);
      dateArray.push(format(date, 'yyyy-MM-dd'));
    }

    // Fetch stats for date range
    const stats = await DailyStats.find({
      userId: user.id,
      date: { $in: dateArray },
    }).sort({ date: 1 });

    // Fetch all user subjects for enrichment
    const subjects = await Subject.find({ userId: user.id });
    const subjectMap = {};
    subjects.forEach(subject => {
      subjectMap[subject._id.toString()] = subject;
    });

    // Create a map of stats by date
    const statsMap = {};
    stats.forEach(stat => {
      statsMap[stat.date] = stat;
    });

    // Build response with all dates (including zeros for missing dates)
    const dailyData = dateArray.map(date => {
      const stat = statsMap[date];
      if (stat) {
        return {
          date,
          totalSeconds: stat.dayTotalSeconds,
          totalSessions: stat.totalSessions,
          subjects: stat.subjectTotals.map(st => ({
            subjectId: st.subjectId,
            seconds: st.seconds,
            sessions: st.sessions,
            subject: subjectMap[st.subjectId.toString()] || null,
          })),
        };
      } else {
        return {
          date,
          totalSeconds: 0,
          totalSessions: 0,
          subjects: [],
        };
      }
    });

    // Calculate totals
    const totalSeconds = dailyData.reduce((sum, day) => sum + day.totalSeconds, 0);
    const totalSessions = dailyData.reduce((sum, day) => sum + day.totalSessions, 0);

    // Calculate per-subject totals
    const subjectTotals = {};
    stats.forEach(stat => {
      stat.subjectTotals.forEach(st => {
        const subjectId = st.subjectId.toString();
        if (!subjectTotals[subjectId]) {
          subjectTotals[subjectId] = {
            subjectId,
            seconds: 0,
            sessions: 0,
            subject: subjectMap[subjectId] || null,
          };
        }
        subjectTotals[subjectId].seconds += st.seconds;
        subjectTotals[subjectId].sessions += st.sessions;
      });
    });

    return NextResponse.json({
      dailyData,
      summary: {
        totalSeconds,
        totalSessions,
        days,
        subjectTotals: Object.values(subjectTotals).sort((a, b) => b.seconds - a.seconds),
      },
    });
  } catch (error) {
    console.error('Get stats range error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

