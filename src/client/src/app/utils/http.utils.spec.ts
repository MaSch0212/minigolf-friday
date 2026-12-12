import { HttpResponse } from '@angular/common/http';

import { assertBody } from './http.utils';

describe('http utils', () => {
  it('assertBody returns the response body', () => {
    expect(assertBody(new HttpResponse({ body: { id: 1 } }))).toEqual({ id: 1 });
  });
});
