import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
const SECRET = process.env.INTERNAL_LOGS_SECRET;

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  // 1. Security Check (Header or Query Param)
  const authHeader = request.headers.get('x-internal-secret');
  const authQuery = searchParams.get('secret');

  if (!SECRET) {
    console.warn('[logs-api] INTERNAL_LOGS_SECRET is not set in environment variables');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  if (authHeader !== SECRET && authQuery !== SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const format = searchParams.get('format');
  const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 1000);
  const filterLevel = searchParams.get('level');
  // Default to 'worker' service if not specified, unless they ask for all
  const filterService = searchParams.get('service') || 'worker';
  const filterContains = searchParams.get('contains')?.toLowerCase();
  const filterSince = searchParams.get('since');
  const filterUntil = searchParams.get('until');

  try {
    if (!fs.existsSync(LOG_DIR)) {
      if (format === 'raw') return new Response('Log directory not found.', { headers: { 'Content-Type': 'text/plain' } });
      return NextResponse.json({ source: 'none', count: 0, logs: [] });
    }

    // Get all log files in the directory
    let files = fs.readdirSync(LOG_DIR)
      .filter(f => f.endsWith('.log'))
      .map(f => ({
        name: f,
        path: path.join(LOG_DIR, f),
        mtime: fs.statSync(path.join(LOG_DIR, f)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime); // Newest first

    if (files.length === 0) {
      if (format === 'raw') return new Response('No log files found.', { headers: { 'Content-Type': 'text/plain' } });
      return NextResponse.json({ source: 'none', count: 0, logs: [] });
    }

    const results = [];
    
    // Iterate through files starting from the newest
    for (const file of files) {
      if (results.length >= limit) break;

      const fileLogs = await readLogsFromFile(file.path, limit - results.length, {
        filterLevel,
        filterService: filterService === 'all' ? null : filterService,
        filterContains,
        filterSince,
        filterUntil
      });
      
      results.push(...fileLogs);
    }

    if (format === 'raw') {
      if (results.length === 0) {
        return new Response('No logs matched your filters.', { headers: { 'Content-Type': 'text/plain' } });
      }

      const rawOutput = results.slice(0, limit)
        .reverse() // Terminal order: oldest to newest
        .map(entry => entry.message)
        .join('\n');
      return new Response(rawOutput, { headers: { 'Content-Type': 'text/plain' } });
    }

    return NextResponse.json({
      source: 'worker-file',
      count: results.length,
      logs: results.slice(0, limit)
    });

  } catch (err) {
    console.error('[logs-api] fetch failed', err);
    return NextResponse.json({ error: 'Failed to read logs: ' + err.message }, { status: 500 });
  }
}

async function readLogsFromFile(filePath, limit, filters) {
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const lines = [];
  for await (const line of rl) {
    try {
      if (!line.trim()) continue;
      const entry = JSON.parse(line);
      
      // Apply filters (null or empty string means "don't filter")
      if (filters.filterLevel && entry.level && entry.level.toLowerCase() !== filters.filterLevel.toLowerCase()) continue;
      if (filters.filterService && entry.service && entry.service.toLowerCase() !== filters.filterService.toLowerCase()) continue;
      if (filters.filterContains && entry.message && !entry.message.toLowerCase().includes(filters.filterContains)) continue;
      
      if (filters.filterSince && entry.timestamp) {
        if (new Date(entry.timestamp) < new Date(filters.filterSince)) continue;
      }
      if (filters.filterUntil && entry.timestamp) {
        if (new Date(entry.timestamp) > new Date(filters.filterUntil)) continue;
      }

      lines.push(entry);
    } catch (e) {
      // Skip invalid JSON lines
    }
  }

  // Since we want newest first and winston appends, we should reverse the lines from this file
  return lines.reverse().slice(0, limit);
}
