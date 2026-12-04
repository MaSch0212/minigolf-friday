import { onDocumentVisibilityChange$ } from './event.utils';

describe('event utils', () => {
  it('onDocumentVisibilityChange$ emits whether the document is visible', () => {
    const values: boolean[] = [];
    const subscription = onDocumentVisibilityChange$().subscribe(x => values.push(x));
    const hidden = jest.spyOn(document, 'hidden', 'get');

    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(values).toEqual([false, true]);
    subscription.unsubscribe();
    hidden.mockRestore();
  });
});
