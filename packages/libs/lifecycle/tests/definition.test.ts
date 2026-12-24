import { describe, expect, it } from 'vitest';

import {
  defineEffect,
  defineLifecycle,
  describeLifecycle,
  LifecycleError,
  type LifecycleRecord,
  type LifecycleDefinition,
} from '../src/index.js';
import { ticketLifecycle } from './fixtures/ticket.js';

interface DoorTypes {
  record: LifecycleRecord;
  state: 'open' | 'shut';
}

function attempt(build: () => unknown): string {
  try {
    build();
  } catch (error) {
    expect(error).toBeInstanceOf(LifecycleError);
    return (error as LifecycleError).message;
  }
  throw new Error('The definition was accepted.');
}

describe('defineLifecycle', () => {
  it('reports the first invalid declaration in validation order', () => {
    const invalidTrigger = {
      transition: 'missing',
      when: 'open' as const,
      after: () => 1,
    };
    const effect = defineEffect<DoorTypes>({
      name: 'doors.chime',
      onSuccess: 'missing',
      run: () => null,
    });
    const definition: LifecycleDefinition<DoorTypes> = {
      name: 'doors',
      initial: 'open',
      states: ['open', { name: 'shut', final: true }],
      transitions: { shut: { from: 'open', to: 'shut', effects: [effect] } },
      triggers: { auto: invalidTrigger },
    };
    const firstError = (changes: Partial<LifecycleDefinition<DoorTypes>>) =>
      attempt(() => defineLifecycle<DoorTypes>({ ...definition, ...changes }));
    expect(firstError({ version: 0, states: [] })).toBe(
      'Lifecycle "doors": the version is not a positive integer.',
    );
    expect(firstError({ initial: 'shut', states: ['open', 'open'] })).toBe(
      'Lifecycle "doors": state "open" repeats.',
    );
    expect(firstError({ states: ['shut'], dueAtField: 'id' })).toBe(
      'Lifecycle "doors": initial names unknown state "open".',
    );
    expect(firstError({ dueAtField: 'id', transitions: {} })).toBe(
      'Lifecycle "doors": dueAtField must be a distinct record field.',
    );
    expect(
      firstError({
        transitions: {
          swing: { from: 'open', to: ['open', 'shut'], accept: ['id'] },
        },
      }),
    ).toBe(
      'Lifecycle "doors": transition "swing" can reach 2 states and needs a route.',
    );
    expect(
      firstError({ transitions: {}, onLeaveState: { shut: () => undefined } }),
    ).toBe(
      'Lifecycle "doors": state "open" has no way out; mark it final or add a transition.',
    );
    expect(firstError({ onLeaveState: { shut: () => undefined } })).toBe(
      'Lifecycle "doors": onLeaveState.shut can never run: "shut" is final.',
    );
    expect(firstError({})).toBe(
      'Lifecycle "doors": effect "doors.chime" continues with unknown transition "missing".',
    );
    expect(
      firstError({ transitions: { shut: { from: 'open', to: 'shut' } } }),
    ).toBe(
      'Lifecycle "doors": trigger "auto" fires unknown transition "missing".',
    );
  });

  it('fills in the defaults a lifecycle leaves out', () => {
    expect(ticketLifecycle).toMatchObject({
      name: 'tickets',
      collection: 'tickets',
      stateField: 'status',
      changedAtField: 'statusChangedAt',
    });
  });

  it('rejects a transition into a state it does not declare', () => {
    expect(
      attempt(() =>
        defineLifecycle<DoorTypes>({
          name: 'doors',
          initial: 'open',
          states: ['open', { name: 'shut', final: true }],
          transitions: {
            // @ts-expect-error -- the type also rejects it
            lock: { from: 'shut', to: 'locked' },
          },
        }),
      ),
    ).toContain('unknown state "locked"');
  });

  it('requires a route when a transition can reach more than one state', () => {
    expect(
      attempt(() =>
        defineLifecycle<DoorTypes>({
          name: 'doors',
          initial: 'open',
          states: ['open', { name: 'shut', final: true }],
          transitions: { swing: { from: 'open', to: ['open', 'shut'] } },
        }),
      ),
    ).toContain('needs a route');
  });

  it('rejects a trigger waiting where its transition cannot start', () => {
    expect(
      attempt(() =>
        defineLifecycle<DoorTypes>({
          name: 'doors',
          initial: 'open',
          states: ['open', { name: 'shut', final: true }],
          transitions: { shut: { from: 'open', to: 'shut' } },
          triggers: {
            autoShut: { transition: 'shut', when: 'shut', after: () => 1 },
          },
        }),
      ),
    ).toContain('cannot start');
  });

  it('rejects an effect that continues with an unknown transition', () => {
    const effect = defineEffect<DoorTypes>({
      name: 'doors.chime',
      onSuccess: 'lock',
      run: () => null,
    });
    expect(
      attempt(() =>
        defineLifecycle<DoorTypes>({
          name: 'doors',
          initial: 'open',
          states: ['open', { name: 'shut', final: true }],
          transitions: {
            shut: { from: 'open', to: 'shut', effects: [effect] },
          },
        }),
      ),
    ).toContain('unknown transition "lock"');
  });

  it('describes itself for a client without exposing callbacks', () => {
    const description = describeLifecycle(ticketLifecycle);
    expect(description.transitions).toContainEqual({
      name: 'replyToCustomer',
      title: 'replyToCustomer',
      from: ['open'],
      to: ['awaitingCustomer'],
      effects: ['tickets.notifyCustomer'],
      accept: [],
      manual: true,
      meta: {},
    });
    expect(description.triggers).toEqual([
      { name: 'autoClose', transition: 'close', when: ['awaitingCustomer'] },
    ]);
    expect(JSON.parse(JSON.stringify(description))).toEqual(description);
  });
});
