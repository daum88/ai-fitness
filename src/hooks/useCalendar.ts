import { useState, useCallback } from 'react';
import { calendarManager, WorkoutCalendarEvent, CalendarIntegration } from '../services/calendarManager';
import { WorkoutPlan, CalendarProvider } from '../types/database';

export interface ScheduleWorkoutOptions {
  workoutPlan: WorkoutPlan;
  date: Date;
  time: string; // HH:MM format
  duration: number; // minutes
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    interval?: number;
    daysOfWeek?: number[];
    until?: Date;
  };
  reminder?: number; // minutes before
}

export const useCalendar = () => {
  const [scheduledEvents, setScheduledEvents] = useState<WorkoutCalendarEvent[]>([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [availableIntegrations] = useState<CalendarIntegration[]>(
    calendarManager.getAvailableIntegrations()
  );

  // Schedule a single workout
  const scheduleWorkout = useCallback(async (options: ScheduleWorkoutOptions) => {
    try {
      setIsScheduling(true);
      
      // Parse time and create the scheduled date
      const [hours, minutes] = options.time.split(':').map(Number);
      const scheduledTime = new Date(options.date);
      scheduledTime.setHours(hours, minutes, 0, 0);

      // Create calendar event
      const event = calendarManager.createWorkoutEvent(
        options.workoutPlan,
        scheduledTime,
        options.duration
      );

      // Add recurring information if provided
      if (options.recurring) {
        event.recurring = {
          frequency: options.recurring.frequency,
          interval: options.recurring.interval || 1,
          daysOfWeek: options.recurring.daysOfWeek,
          until: options.recurring.until
        };
      }

      // Add custom reminder if provided
      if (options.reminder !== undefined) {
        event.reminder = options.reminder;
      }

      // Add to local state
      setScheduledEvents(prev => [...prev, event]);

      return event;
    } catch (error) {
      console.error('Failed to schedule workout:', error);
      throw error;
    } finally {
      setIsScheduling(false);
    }
  }, []);

  // Schedule recurring workouts
  const scheduleRecurringWorkouts = useCallback(async (
    workoutPlan: WorkoutPlan,
    startDate: Date,
    daysOfWeek: number[],
    time: string,
    duration: number = 60,
    endDate?: Date
  ) => {
    try {
      setIsScheduling(true);
      
      const [hours, minutes] = time.split(':').map(Number);
      const events: WorkoutCalendarEvent[] = [];
      
      // Create events for each specified day of the week
      daysOfWeek.forEach(dayOfWeek => {
        const scheduleDate = new Date(startDate);
        
        // Find the next occurrence of this day of the week
        const dayDiff = (dayOfWeek - scheduleDate.getDay() + 7) % 7;
        scheduleDate.setDate(scheduleDate.getDate() + dayDiff);
        scheduleDate.setHours(hours, minutes, 0, 0);

        const event = calendarManager.createWorkoutEvent(workoutPlan, scheduleDate, duration);
        event.recurring = {
          frequency: 'weekly',
          interval: 1,
          daysOfWeek: [dayOfWeek],
          until: endDate
        };

        events.push(event);
      });

      setScheduledEvents(prev => [...prev, ...events]);
      return events;
    } catch (error) {
      console.error('Failed to schedule recurring workouts:', error);
      throw error;
    } finally {
      setIsScheduling(false);
    }
  }, []);

  // Add to calendar app
  const addToCalendar = useCallback(async (
    event: WorkoutCalendarEvent,
    provider: CalendarProvider
  ) => {
    try {
      await calendarManager.openInCalendar(event, provider);
      return true;
    } catch (error) {
      console.error('Failed to add to calendar:', error);
      throw error;
    }
  }, []);

  // Download iCal file
  const downloadICalFile = useCallback((event: WorkoutCalendarEvent, filename?: string) => {
    try {
      calendarManager.downloadICalFile(event, filename);
      return true;
    } catch (error) {
      console.error('Failed to download iCal file:', error);
      throw error;
    }
  }, []);

  // Generate weekly schedule
  const generateWeeklySchedule = useCallback((
    workoutPlans: WorkoutPlan[],
    startDate: Date,
    schedule: { [dayOfWeek: number]: { plan: WorkoutPlan; time: string; duration: number } }
  ) => {
    try {
      const events = calendarManager.generateWeeklySchedule(workoutPlans, startDate, schedule);
      setScheduledEvents(prev => [...prev, ...events]);
      return events;
    } catch (error) {
      console.error('Failed to generate weekly schedule:', error);
      throw error;
    }
  }, []);

  // Remove scheduled event
  const removeScheduledEvent = useCallback((eventId: string) => {
    setScheduledEvents(prev => prev.filter(event => event.id !== eventId));
  }, []);

  // Clear all scheduled events
  const clearScheduledEvents = useCallback(() => {
    setScheduledEvents([]);
  }, []);

  // Get events for a specific date
  const getEventsForDate = useCallback((date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return scheduledEvents.filter(event => {
      const eventDateStr = event.startTime.toISOString().split('T')[0];
      return eventDateStr === dateStr;
    });
  }, [scheduledEvents]);

  // Get upcoming events
  const getUpcomingEvents = useCallback((limit: number = 5) => {
    const now = new Date();
    return scheduledEvents
      .filter(event => event.startTime > now)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .slice(0, limit);
  }, [scheduledEvents]);

  // Calculate weekly schedule stats
  const getWeeklyStats = useCallback(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay()); // Start of current week
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6); // End of current week

    const weekEvents = scheduledEvents.filter(event => {
      return event.startTime >= weekStart && event.startTime <= weekEnd;
    });

    const totalWorkouts = weekEvents.length;
    const totalDuration = weekEvents.reduce((sum, event) => {
      const duration = (event.endTime.getTime() - event.startTime.getTime()) / (1000 * 60);
      return sum + duration;
    }, 0);
    const totalCalories = weekEvents.reduce((sum, event) => {
      return sum + (event.estimatedCalories || 0);
    }, 0);

    return {
      totalWorkouts,
      totalDuration: Math.round(totalDuration),
      totalCalories: Math.round(totalCalories),
      averageDuration: totalWorkouts > 0 ? Math.round(totalDuration / totalWorkouts) : 0
    };
  }, [scheduledEvents]);

  return {
    // State
    scheduledEvents,
    isScheduling,
    availableIntegrations,

    // Actions
    scheduleWorkout,
    scheduleRecurringWorkouts,
    addToCalendar,
    downloadICalFile,
    generateWeeklySchedule,
    removeScheduledEvent,
    clearScheduledEvents,

    // Getters
    getEventsForDate,
    getUpcomingEvents,
    getWeeklyStats
  };
};

export default useCalendar;
