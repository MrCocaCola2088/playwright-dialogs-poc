import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { SettingsPage } from '../pages/SettingsPage';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Multi-tenant SaaS Demo (HumanEvolution)
 * Entry:       /login
 * Happy path:  /login → /dashboard → /settings → danger-zone (delete / logout confirms)
 *
 * Key HTML elements & preferred selectors:
 *   - [data-testid="email-input"]              Login email field
 *   - [data-testid="password-input"]           Login password
 *   - [data-testid="submit-login"]             Login button
 *   - [data-testid="user-menu"]                Avatar / user dropdown
 *   - [data-testid="nav-settings"]             Settings link in main nav
 *   - [data-testid="danger-zone"]              Container for destructive actions
 *   - [data-testid="delete-account-btn"]       Button that triggers confirm dialog
 *   - [data-testid="logout-btn"]               Button that triggers beforeunload / confirm
 *   - [data-testid="rename-workspace-btn"]     Button that triggers prompt dialog
 *   - [data-testid="workspace-name"]           Display of current workspace name
 *
 * Known dynamic / flaky regions:
 *   - Native browser dialogs (alert / confirm / prompt) — must be handled with page.on('dialog')
 *   - beforeunload dialogs on unsaved changes
 *   - Toast notifications (role="status") after successful actions
 *   - Loading skeletons while settings load
 *
 * Agent / MCP notes:
 *   Prefer data-testid over CSS/XPath.
 *   Always register dialog handlers BEFORE clicking the trigger button.
 *   Accept/dismiss dialogs explicitly; default is dismiss.
 *   After login, wait for [data-testid="dashboard-ready"] or main nav.
 * -----------------------------------------------
 */

test.describe('Native Dialogs & Unload Handling', () => {
  test.beforeEach(async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('demo@humanevolution.online', 'demo');
    await expect(page.getByTestId('dashboard-ready')).toBeVisible();
  });

  test('confirm dialog on delete account — accept deletes', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goToSettings();

    const settings = new SettingsPage(page);
    await settings.openDangerZone();

    page.once('dialog', async (dialog) => {
      expect(dialog.type()).toBe('confirm');
      expect(dialog.message()).toContain('delete your account');
      await dialog.accept();
    });

    await settings.clickDeleteAccount();
    await expect(page.getByRole('status')).toContainText(/account deleted|signed out/i);
  });

  test('confirm dialog on delete account — dismiss keeps account', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goToSettings();

    const settings = new SettingsPage(page);
    await settings.openDangerZone();

    page.once('dialog', async (dialog) => {
      expect(dialog.type()).toBe('confirm');
      await dialog.dismiss();
    });

    await settings.clickDeleteAccount();
    await expect(page.getByTestId('danger-zone')).toBeVisible();
    await expect(page.getByTestId('workspace-name')).toBeVisible();
  });

  test('prompt dialog to rename workspace', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goToSettings();

    const settings = new SettingsPage(page);

    page.once('dialog', async (dialog) => {
      expect(dialog.type()).toBe('prompt');
      expect(dialog.defaultValue()).toBeTruthy();
      await dialog.accept('New Workspace Name');
    });

    await settings.clickRenameWorkspace();
    await expect(page.getByTestId('workspace-name')).toHaveText('New Workspace Name');
  });

  test('beforeunload dialog when leaving with unsaved changes', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goToSettings();

    const settings = new SettingsPage(page);
    await settings.makeUnsavedChange();

    page.once('dialog', async (dialog) => {
      expect(dialog.type()).toBe('beforeunload');
      await dialog.accept();
    });

    await page.goto('/dashboard');
    await expect(page.getByTestId('dashboard-ready')).toBeVisible();
  });
});
