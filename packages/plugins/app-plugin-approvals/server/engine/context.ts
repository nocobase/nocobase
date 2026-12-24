import { TaskActions } from './task-actions.js';
import { Precheck } from './precheck.js';
import { DocumentData } from './document-data.js';
import { Documents } from './documents.js';
import { type UsesScope } from '../../shared/user-scope.js';
import { scopeLookup } from './assignees.js';

import { AsyncLocalStorage } from 'node:async_hooks';

import { COLLECTIONS } from '../../shared/names.js';
import { type HookExecutionBudget } from '../code/sandbox.js';

import { type EventRow, type NodeRunRow } from './rows.js';

import { type ApprovalKernel } from './kernel.js';
import { EngineStore } from './store.js';
import { type EngineOptions, type Prepared } from './types.js';

import { EngineHooks } from './hooks.js';
import { PathPreview } from './preview.js';
import { Progression } from './progression.js';
import { RunningLifecycle } from './running.js';
import { Transitions } from './transitions.js';

// One context per engine keeps transaction state and the extension kernel shared across modules.
export class EngineContext {
  public readonly store: EngineStore;
  public readonly usesScope: UsesScope;
  public readonly clock: () => Date;
  public readonly prepared: AsyncLocalStorage<{
    documentId: string;
    data: Prepared;
  }> = new AsyncLocalStorage();
  public readonly hookBudget: AsyncLocalStorage<HookExecutionBudget> =
    new AsyncLocalStorage();

  public readonly documents: Documents = new Documents(this);
  public readonly data: DocumentData = new DocumentData(this);
  public readonly precheck: Precheck = new Precheck(this);
  public readonly taskActions: TaskActions = new TaskActions(this);
  public readonly running: RunningLifecycle = new RunningLifecycle(this);
  public readonly hooks: EngineHooks = new EngineHooks(this);
  public readonly progression: Progression = new Progression(this);
  public readonly preview: PathPreview = new PathPreview(this);
  public readonly transitions: Transitions = new Transitions(this);
  public constructor(
    public readonly options: EngineOptions,
    public readonly onRun: Transitions['onRun'],
  ) {
    this.usesScope = scopeLookup(options.extensions?.checks());
    this.clock = options.clock ?? (() => new Date());
    this.store = new EngineStore(
      options,
      this.transitions.notice.bind(this.transitions),
    );
    this.kernel = this.createKernel();
  }

  public readonly kernel: ApprovalKernel;
  private createKernel(): ApprovalKernel {
    return {
      options: this.options,
      documentOf: (op) => this.transitions.documentOf(op),
      resolveAssignees: this.progression.resolveAssignees.bind(
        this.progression,
      ),
      resumeNode: (input) => this.progression.resume(input),
      startDocument: ({
        source,
        skipDraft,
        trustedValues,
        skipEnabled = false,
        skipInitiator = false,
        applicantId,
        ...input
      }) => {
        if (!source.trim()) throw new Error('An approval source is required.');
        return this.documents.start(
          { ...input, actor: { id: applicantId } },
          {
            source,
            skipEnabled,
            skipInitiator,
            ...(skipDraft ? { skipDraft } : {}),
            ...(trustedValues ? { trustedValues } : {}),
          },
        );
      },
      hasProcessed: (db, documentId) =>
        this.documents.hasProcessed(db, documentId),
      deleteDraft: ({ documentId, source, onDelete }) => {
        if (!source.trim()) throw new Error('An approval source is required.');
        return this.documents.removeDraft(
          { documentId, actor: { id: 'system' } },
          source,
          onDelete,
        );
      },
      terminateDocument: ({ source, ...input }) => {
        if (!source.trim()) throw new Error('An approval source is required.');
        return this.documents.terminate(
          { ...input, actor: { id: 'system', admin: true } },
          source,
        );
      },
      events: (db) => db.repository<EventRow>(COLLECTIONS.events),
      nodeRecords: (db) => db.repository<NodeRunRow>(COLLECTIONS.nodeRuns),
      beforeTaskAction: this.taskActions.beforeTaskAction.bind(
        this.taskActions,
      ),
      afterAct: this.hooks.afterAct.bind(this.hooks),
      afterEnter: this.hooks.afterEnter.bind(this.hooks),
      afterLeave: this.hooks.afterLeave.bind(this.hooks),
      bump: this.transitions.bump.bind(this.transitions),
      clock: this.clock.bind(this),
      closeTask: this.store.closeTask.bind(this.store),
      confirmAfterRollback: this.transitions.confirmAfterRollback.bind(
        this.transitions,
      ),
      createTask: this.store.createTask.bind(this.store),
      documentTransition: this.transitions.documentTransition.bind(
        this.transitions,
      ),
      event: this.store.event.bind(this.store),
      finishNodeRun: this.store.finishNodeRun.bind(this.store),
      notice: this.transitions.notice.bind(this.transitions),
      onDocument: this.transitions.onDocument.bind(this.transitions),
      operation: this.transitions.operation.bind(this.transitions),
      nodeTasks: this.store.nodeTasks.bind(this.store),
      person: this.transitions.person.bind(this.transitions),
      request: this.transitions.request.bind(this.transitions),
      requireApplicant: this.transitions.requireApplicant.bind(
        this.transitions,
      ),
      run: this.store.run.bind(this.store),
      saveRequest: this.transitions.saveRequest.bind(this.transitions),
      setRun: this.store.setRun.bind(this.store),
      settleNode: this.progression.settleNode.bind(this.progression),
      task: this.store.task.bind(this.store),
      tasks: this.store.tasks.bind(this.store),
      transaction: this.transitions.transaction.bind(this.transitions),
      replaceTask: this.progression.replaceTask.bind(this.progression),
      updateTask: this.store.updateTask.bind(this.store),
    };
  }
}
