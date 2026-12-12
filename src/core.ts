namespace Fieldhouse {
  export type EventType = 'time' | 'distance';
  export type ResultStatus = 'DNS' | 'DNF' | 'DQ' | 'NM';
  export interface Entry {
    athleteId: string;
    value?: number;
    status?: ResultStatus;
  }
  export interface CompetitionEvent {
    id: string;
    name: string;
    category: string;
    type: EventType;
    time: string;
    entries: Entry[];
  }
  export interface Athlete {
    id: string;
    name: string;
    club: string;
    bib: string;
  }
  export interface Meet {
    id: string;
    name: string;
    date: string;
    venue: string;
    athletes: Athlete[];
    events: CompetitionEvent[];
  }
  export interface Workspace {
    selectedMeetId: string;
    meets: Meet[];
  }

  export function parsePerformance(input: string, type: EventType): number {
    const text = String(input).trim();
    if (!text) throw new Error('Enter a performance.');
    let value;
    if (type === 'time' && text.includes(':')) {
      if (!/^\d+:[0-5]\d(?:\.\d{1,2})?$/.test(text)) throw new Error('Use seconds or minutes:seconds (for example 1:04.25).');
      const [minutes, seconds] = text.split(':').map(Number);
      value = minutes * 60 + seconds;
    } else {
      if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error('Enter a positive number with up to two decimal places.');
      value = Number(text);
    }
    if (!Number.isFinite(value) || value <= 0) throw new Error('Performance must be greater than zero.');
    return Math.round(value * 100);
  }

  export function formatPerformance(value: number, type: EventType): string {
    if (!Number.isInteger(value) || value <= 0) return '—';
    const number = value / 100;
    if (type === 'time' && number >= 60) {
      const minutes = Math.floor(number / 60);
      return `${minutes}:${(number - minutes * 60).toFixed(2).padStart(5, '0')}`;
    }
    return number.toFixed(2);
  }

  export function rankEntries(event: Pick<CompetitionEvent, 'type' | 'entries'>): (Entry & { rank: number | null })[] {
    const entries = event.entries.map(entry => ({ ...entry }));
    entries.sort((a, b) => {
      const aValid = a.value !== undefined && Number.isInteger(a.value) && a.value > 0;
      const bValid = b.value !== undefined && Number.isInteger(b.value) && b.value > 0;
      if (aValid && bValid && a.value !== undefined && b.value !== undefined) return event.type === 'time' ? a.value - b.value : b.value - a.value;
      if (aValid !== bValid) return aValid ? -1 : 1;
      return 0;
    });
    let lastValue: number | null = null;
    let lastRank = 0;
    let placed = 0;
    return entries.map(entry => {
      if (entry.value === undefined || !Number.isInteger(entry.value) || entry.value <= 0) return { ...entry, rank: null };
      placed++;
      if (entry.value !== lastValue) lastRank = placed;
      lastValue = entry.value;
      return { ...entry, rank: lastRank };
    });
  }

}

if (typeof module === 'object' && module.exports) module.exports = Fieldhouse;
