import { inject, signal } from '@angular/core';
import { toApiError } from '@core/http/api-error';
import { Confirm, Question } from '@layouts/admin-layout/confirm';
import { adminMessage } from './errors';

/** After these the server may or may not have applied the change. */
const UNKNOWN = ['network', 'timeout', 'server', 'unknown'];

export interface Step {
  ask?: Question;
  task(): Promise<unknown>;
  done: string;
  /** Reads the authoritative state again: after success, a conflict or an unknown result. */
  reload?(): void;
}

/**
 * One mutation at a time for critical actions: confirmed, never retried and never shown as done
 * before the server says so. Runs in an injection context.
 */
export function adminOperation() {
  const confirm = inject(Confirm);
  const busy = signal(false);
  const error = signal('');
  const notice = signal('');

  async function run({ ask, task, done, reload }: Step): Promise<boolean> {
    if (busy()) return false;
    busy.set(true);
    error.set('');
    notice.set('');
    try {
      if (ask && !(await confirm.ask(ask))) return false;
      await task();
      notice.set(done);
      reload?.();
      return true;
    } catch (failure) {
      const { kind } = toApiError(failure);
      if (UNKNOWN.includes(kind)) {
        error.set('No sabemos si la operación se aplicó. Revisa el estado antes de repetirla.');
      } else {
        error.set(adminMessage(failure));
      }
      if (kind === 'conflict' || UNKNOWN.includes(kind)) reload?.();
      return false;
    } finally {
      busy.set(false);
    }
  }

  return { busy, error, notice, run };
}
