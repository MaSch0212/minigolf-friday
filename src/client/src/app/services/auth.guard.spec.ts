import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterStateSnapshot } from '@angular/router';

import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { aUser } from '../../testing/data';
import { Role, User } from '../models/parsed-models';

describe('AuthGuard', () => {
  const state = { url: '/manage/maps' } as RouterStateSnapshot;

  function setup(user: User | undefined) {
    const router = { navigate: jest.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: { token: () => (user ? { user } : null) } },
      ],
    });
    return { router, guard: TestBed.inject(AuthGuard) };
  }

  it.each<[Role, boolean]>([
    ['player', false],
    ['admin', true],
  ])('lets a %s in (admin route: %s)', async (role, needsAdminRights) => {
    const { guard, router } = setup(aUser({ roles: [role] }));

    await expect(guard.canActivate(state, { needsAdminRights })).resolves.toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('sends a signed out visitor to the login page', async () => {
    const { guard, router } = setup(undefined);

    await expect(guard.canActivate(state, { needsAdminRights: false })).resolves.toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/manage/maps' },
    });
  });

  it('sends a player on an admin route to the unauthorized page', async () => {
    const { guard, router } = setup(aUser());

    await expect(guard.canActivate(state, { needsAdminRights: true })).resolves.toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/unauthorized'], {
      queryParams: { url: '/manage/maps' },
    });
  });
});
