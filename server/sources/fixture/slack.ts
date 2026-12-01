// The fixture Slack adapter (plan §8 step 2): channel history with oldest/latest bounds (oldest ≤ ts <
// latest), newest first, cursors and a configurable page size; whole threads (root, then replies oldest
// first), with reactions and edits; deletions shaped as E-1 is expected to record them (provisional);
// channel errors. Every call goes through the fixture gate (faults, barriers, counters, latency).
import { slackError } from '../errors.ts';
import { SlackSourceError, type SlackPage, type SlackPort } from '../ports.ts';
import { assertSlackTs, compareSlackTs } from '../slackTime.ts';
import type { FaultError } from './control.ts';
import type { FixtureGate } from './gate.ts';
import type { FixtureWorld } from './world.ts';

export interface FixtureSlackOptions {
  /** limits.slack.historyPageSize. */
  readonly historyPageSize: number;
  /** Replies page size; defaults to the history page size. */
  readonly threadPageSize?: number;
}

const toError = (fault: FaultError): Error =>
  fault.port === 'slack' ? new SlackSourceError(fault.kind, fault.code) : new Error(`a ${fault.port} fault on the Slack port`);

/** An opaque cursor: the offset of the next message in the full result. */
const CURSOR = /^fx1:(\d+)$/;

function page<T extends SlackPage['messages'][number]>(all: readonly T[], cursor: string | null, size: number): SlackPage {
  let start = 0;
  if (cursor !== null) {
    const match = CURSOR.exec(cursor);
    if (!match) throw new TypeError(`fixture Slack: invalid cursor ${cursor}`);
    start = Number(match[1]);
  }
  const end = start + size;
  return { messages: all.slice(start, end), nextCursor: end < all.length ? `fx1:${end}` : null };
}

export function createFixtureSlackPort(world: FixtureWorld, gate: FixtureGate, options: FixtureSlackOptions): SlackPort {
  const historySize = options.historyPageSize;
  const threadSize = options.threadPageSize ?? historySize;
  if (!(historySize > 0 && threadSize > 0)) throw new RangeError('fixture Slack: page sizes must be positive');

  return {
    readHistory(channelId, window, cursor) {
      return gate.run(
        { port: 'slack', method: 'readHistory', channelId },
        () => {
          assertSlackTs(window.oldest);
          assertSlackTs(window.latest);
          const roots = world.slack.roots(channelId);
          if (roots === null) throw slackError('channel_not_found');
          const inRange = roots.filter((m) => compareSlackTs(m.ts, window.oldest) >= 0 && compareSlackTs(m.ts, window.latest) < 0);
          return page(inRange, cursor, historySize);
        },
        toError,
      );
    },
    readThread(channelId, rootTs, cursor) {
      return gate.run(
        { port: 'slack', method: 'readThread', channelId, rootTs },
        () => {
          const thread = world.slack.thread(channelId, rootTs);
          if (thread.kind !== 'ok') throw slackError(thread.kind);
          return page(thread.messages, cursor, threadSize);
        },
        toError,
      );
    },
    getChannel(channelId) {
      return gate.run(
        { port: 'slack', method: 'getChannel', channelId },
        () => {
          const channel = world.slack.channel(channelId);
          if (channel === null) throw slackError('channel_not_found');
          return channel;
        },
        toError,
      );
    },
  };
}
