import { toAutomation, toJob } from './admin-operations.api';

describe('operations mappers', () => {
  it('treats a process as sensitive unless the server says otherwise', () => {
    expect(toAutomation({ code: 'a' }).sensitive).toBe(true);
    expect(toAutomation({ code: 'a', sensitive: false }).sensitive).toBe(false);
  });

  it('never carries a job payload', () => {
    expect(toJob({ id: '1', payload: { authorization: 'x' } })).not.toHaveProperty('payload');
  });
});
