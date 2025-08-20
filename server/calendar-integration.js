const express = require('express');
const jwt = require('jsonwebtoken');
const { google } = require('googleapis');
const axios = require('axios');

// OAuth2 configurations for different calendar providers
const OAUTH_CONFIGS = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback',
    scope: 'https://www.googleapis.com/auth/calendar.readonly'
  },
  outlook: {
    clientId: process.env.OUTLOOK_CLIENT_ID,
    clientSecret: process.env.OUTLOOK_CLIENT_SECRET,
    redirectUri: process.env.OUTLOOK_REDIRECT_URI || 'http://localhost:3000/auth/outlook/callback',
    scope: 'https://graph.microsoft.com/calendars.read'
  },
  apple: {
    // Apple Calendar typically uses CalDAV - would need different implementation
    // For now, we'll provide a placeholder
    enabled: false
  }
};

// In-memory storage for user calendar connections (in production, use database)
const userCalendarConnections = new Map();

function setupCalendarRoutes(app, authenticateToken) {
  
  // Get OAuth URL for calendar provider
  app.get('/api/calendar/auth-url/:provider', authenticateToken, (req, res) => {
    try {
      const { provider } = req.params;
      const userId = req.user.uid;

      if (!OAUTH_CONFIGS[provider] || !OAUTH_CONFIGS[provider].clientId) {
        return res.status(400).json({ error: 'Provider not configured' });
      }

      let authUrl;
      const state = Buffer.from(JSON.stringify({ userId, provider })).toString('base64');

      switch (provider) {
        case 'google':
          const oauth2Client = new google.auth.OAuth2(
            OAUTH_CONFIGS.google.clientId,
            OAUTH_CONFIGS.google.clientSecret,
            OAUTH_CONFIGS.google.redirectUri
          );
          
          authUrl = oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: [OAUTH_CONFIGS.google.scope],
            state: state
          });
          break;

        case 'outlook':
          const params = new URLSearchParams({
            client_id: OAUTH_CONFIGS.outlook.clientId,
            response_type: 'code',
            redirect_uri: OAUTH_CONFIGS.outlook.redirectUri,
            scope: OAUTH_CONFIGS.outlook.scope,
            state: state
          });
          authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`;
          break;

        default:
          return res.status(400).json({ error: 'Unsupported provider' });
      }

      res.json({ authUrl });
    } catch (error) {
      console.error('Error generating auth URL:', error);
      res.status(500).json({ error: 'Failed to generate auth URL' });
    }
  });

  // Handle OAuth callback and exchange code for tokens
  app.post('/api/calendar/connect', authenticateToken, async (req, res) => {
    try {
      const { provider, code, state } = req.body;
      const userId = req.user.uid;

      if (!code || !provider) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      let tokenData;
      let userInfo;

      switch (provider) {
        case 'google':
          const oauth2Client = new google.auth.OAuth2(
            OAUTH_CONFIGS.google.clientId,
            OAUTH_CONFIGS.google.clientSecret,
            OAUTH_CONFIGS.google.redirectUri
          );

          const { tokens } = await oauth2Client.getToken(code);
          oauth2Client.setCredentials(tokens);

          // Get user info
          const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
          const calendarList = await calendar.calendarList.list();
          
          tokenData = tokens;
          userInfo = {
            email: calendarList.data.items?.[0]?.summary || 'Unknown',
            calendars: calendarList.data.items?.length || 0
          };
          break;

        case 'outlook':
          // Exchange code for tokens
          const tokenResponse = await axios.post('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            client_id: OAUTH_CONFIGS.outlook.clientId,
            client_secret: OAUTH_CONFIGS.outlook.clientSecret,
            code: code,
            redirect_uri: OAUTH_CONFIGS.outlook.redirectUri,
            grant_type: 'authorization_code'
          }, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          });

          tokenData = tokenResponse.data;

          // Get user info
          const userResponse = await axios.get('https://graph.microsoft.com/v1.0/me', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
          });

          userInfo = {
            email: userResponse.data.mail || userResponse.data.userPrincipalName,
            calendars: 1 // We'll get actual count later
          };
          break;

        default:
          return res.status(400).json({ error: 'Unsupported provider' });
      }

      // Store connection info
      const connectionKey = `${userId}-${provider}`;
      userCalendarConnections.set(connectionKey, {
        provider,
        userId,
        tokens: tokenData,
        userInfo,
        connected: true,
        lastSync: new Date().toISOString(),
        status: 'connected'
      });

      res.json({
        success: true,
        provider,
        email: userInfo.email,
        status: 'connected'
      });

    } catch (error) {
      console.error('Error connecting calendar:', error);
      res.status(500).json({ error: 'Failed to connect calendar' });
    }
  });

  // Get user's calendar connections
  app.get('/api/calendar/connections', authenticateToken, (req, res) => {
    try {
      const userId = req.user.uid;
      const connections = [];

      ['google', 'outlook', 'apple'].forEach(provider => {
        const connectionKey = `${userId}-${provider}`;
        const connection = userCalendarConnections.get(connectionKey);
        
        if (connection) {
          connections.push({
            provider: connection.provider,
            connected: connection.connected,
            status: connection.status,
            email: connection.userInfo?.email,
            lastSync: connection.lastSync
          });
        }
      });

      res.json({ connections });
    } catch (error) {
      console.error('Error getting connections:', error);
      res.status(500).json({ error: 'Failed to get connections' });
    }
  });

  // Disconnect calendar provider
  app.delete('/api/calendar/disconnect/:provider', authenticateToken, (req, res) => {
    try {
      const { provider } = req.params;
      const userId = req.user.uid;
      const connectionKey = `${userId}-${provider}`;

      userCalendarConnections.delete(connectionKey);

      res.json({ success: true, provider });
    } catch (error) {
      console.error('Error disconnecting calendar:', error);
      res.status(500).json({ error: 'Failed to disconnect calendar' });
    }
  });

  // Sync calendar data and analyze for optimal workout timing
  app.post('/api/calendar/sync', authenticateToken, async (req, res) => {
    try {
      const userId = req.user.uid;
      const syncResults = [];
      let workScheduleDetected = null;

      // Get all connected calendars
      for (const provider of ['google', 'outlook']) {
        const connectionKey = `${userId}-${provider}`;
        const connection = userCalendarConnections.get(connectionKey);

        if (!connection || !connection.connected) continue;

        try {
          let events = [];

          switch (provider) {
            case 'google':
              const oauth2Client = new google.auth.OAuth2();
              oauth2Client.setCredentials(connection.tokens);

              const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
              const now = new Date();
              const futureDate = new Date();
              futureDate.setDate(now.getDate() + 30); // Next 30 days

              const response = await calendar.events.list({
                calendarId: 'primary',
                timeMin: now.toISOString(),
                timeMax: futureDate.toISOString(),
                singleEvents: true,
                orderBy: 'startTime'
              });

              events = response.data.items?.map(event => ({
                id: event.id,
                title: event.summary,
                start: event.start?.dateTime || event.start?.date,
                end: event.end?.dateTime || event.end?.date,
                description: event.description,
                location: event.location
              })) || [];
              break;

            case 'outlook':
              const accessToken = connection.tokens.access_token;
              const eventsResponse = await axios.get('https://graph.microsoft.com/v1.0/me/events', {
                headers: { Authorization: `Bearer ${accessToken}` },
                params: {
                  $select: 'subject,start,end,location,bodyPreview',
                  $top: 100,
                  $filter: `start/dateTime ge '${new Date().toISOString()}'`
                }
              });

              events = eventsResponse.data.value?.map(event => ({
                id: event.id,
                title: event.subject,
                start: event.start.dateTime,
                end: event.end.dateTime,
                description: event.bodyPreview,
                location: event.location?.displayName
              })) || [];
              break;
          }

          // Analyze work schedule patterns
          if (!workScheduleDetected && events.length > 0) {
            workScheduleDetected = analyzeWorkSchedule(events);
          }

          // Update connection with fresh events
          connection.events = events;
          connection.lastSync = new Date().toISOString();
          userCalendarConnections.set(connectionKey, connection);

          syncResults.push({
            provider,
            eventCount: events.length,
            status: 'success'
          });

        } catch (providerError) {
          console.error(`Error syncing ${provider}:`, providerError);
          syncResults.push({
            provider,
            status: 'error',
            error: providerError.message
          });
        }
      }

      res.json({
        success: true,
        syncResults,
        workScheduleDetected,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error syncing calendars:', error);
      res.status(500).json({ error: 'Failed to sync calendars' });
    }
  });

  // Generate optimal workout timing based on calendar data
  app.post('/api/calendar/optimal-timing', authenticateToken, async (req, res) => {
    try {
      const userId = req.user.uid;
      const { chronotype, workSchedule, goals, preferences } = req.body;

      // Get user's calendar events
      const allEvents = [];
      for (const provider of ['google', 'outlook']) {
        const connectionKey = `${userId}-${provider}`;
        const connection = userCalendarConnections.get(connectionKey);
        if (connection?.events) {
          allEvents.push(...connection.events);
        }
      }

      // Analyze optimal timing
      const optimalTiming = generateOptimalTiming(allEvents, chronotype, workSchedule, goals, preferences);

      res.json({
        success: true,
        optimalTiming,
        basedOnEvents: allEvents.length,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error generating optimal timing:', error);
      res.status(500).json({ error: 'Failed to generate optimal timing' });
    }
  });
}

// Helper function to analyze work schedule from calendar events
function analyzeWorkSchedule(events) {
  const workDays = new Map();
  const workKeywords = ['meeting', 'work', 'office', 'call', 'conference', 'standup', 'sync'];

  events.forEach(event => {
    const title = event.title?.toLowerCase() || '';
    const isWorkEvent = workKeywords.some(keyword => title.includes(keyword));

    if (isWorkEvent && event.start && event.end) {
      const startDate = new Date(event.start);
      const endDate = new Date(event.end);
      const dayOfWeek = startDate.getDay(); // 0 = Sunday, 1 = Monday, etc.

      if (!workDays.has(dayOfWeek)) {
        workDays.set(dayOfWeek, { start: [], end: [] });
      }

      workDays.get(dayOfWeek).start.push(startDate.getHours() + startDate.getMinutes() / 60);
      workDays.get(dayOfWeek).end.push(endDate.getHours() + endDate.getMinutes() / 60);
    }
  });

  if (workDays.size === 0) return null;

  // Calculate average work hours
  const avgStart = Array.from(workDays.values())
    .flatMap(day => day.start)
    .reduce((sum, hour) => sum + hour, 0) / Array.from(workDays.values()).flatMap(day => day.start).length;

  const avgEnd = Array.from(workDays.values())
    .flatMap(day => day.end)
    .reduce((sum, hour) => sum + hour, 0) / Array.from(workDays.values()).flatMap(day => day.end).length;

  return {
    start: Math.round(avgStart) + ':00',
    end: Math.round(avgEnd) + ':00',
    daysPerWeek: workDays.size
  };
}

// Helper function to generate optimal workout timing
function generateOptimalTiming(events, chronotype, workSchedule, goals, preferences) {
  const busyTimes = new Map();
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Analyze busy times from calendar
  events.forEach(event => {
    if (event.start && event.end) {
      const startDate = new Date(event.start);
      const dayOfWeek = startDate.getDay();
      const hour = startDate.getHours();

      if (!busyTimes.has(dayOfWeek)) {
        busyTimes.set(dayOfWeek, new Set());
      }
      busyTimes.get(dayOfWeek).add(hour);
    }
  });

  // Generate recommendations based on chronotype and schedule
  const recommendations = daysOfWeek.map((day, index) => {
    const dayBusyTimes = busyTimes.get(index) || new Set();
    const availableHours = [];

    // Find available hours (6 AM to 10 PM)
    for (let hour = 6; hour <= 22; hour++) {
      if (!dayBusyTimes.has(hour)) {
        availableHours.push(hour);
      }
    }

    // Apply chronotype preferences
    let optimalTimes = availableHours;
    if (chronotype === 'morning') {
      optimalTimes = availableHours.filter(h => h >= 6 && h <= 10);
    } else if (chronotype === 'evening') {
      optimalTimes = availableHours.filter(h => h >= 17 && h <= 21);
    }

    // Default to early morning or evening if no optimal times found
    if (optimalTimes.length === 0) {
      optimalTimes = chronotype === 'morning' ? [6, 7] : [18, 19];
    }

    return {
      day,
      suggestedTimes: optimalTimes.slice(0, 3).map(h => `${h}:00`),
      availability: availableHours.length > 0 ? 'high' : 'low',
      reasoning: generateReasoning(chronotype, optimalTimes, dayBusyTimes.size)
    };
  });

  return {
    weeklySchedule: recommendations,
    summary: {
      bestDays: recommendations
        .filter(r => r.availability === 'high')
        .map(r => r.day)
        .slice(0, 3),
      chronotypeMatch: chronotype,
      averageAvailability: recommendations.reduce((sum, r) => sum + (r.availability === 'high' ? 1 : 0), 0) / 7
    }
  };
}

function generateReasoning(chronotype, optimalTimes, busyEventCount) {
  let reasoning = '';
  
  if (optimalTimes.length > 0) {
    const avgTime = optimalTimes.reduce((sum, t) => sum + t, 0) / optimalTimes.length;
    if (avgTime < 10) {
      reasoning = 'Morning workout recommended - ';
    } else if (avgTime > 17) {
      reasoning = 'Evening workout recommended - ';
    } else {
      reasoning = 'Midday workout recommended - ';
    }
  }

  if (busyEventCount === 0) {
    reasoning += 'completely free day, perfect for longer sessions';
  } else if (busyEventCount < 3) {
    reasoning += 'light schedule, good flexibility for workout timing';
  } else {
    reasoning += 'busy day, shorter high-intensity sessions recommended';
  }

  return reasoning;
}

module.exports = { setupCalendarRoutes };
