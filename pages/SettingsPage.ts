import { Page } from '@playwright/test';

export class SettingsPage {
  constructor(private readonly page: Page) {}

  async openDangerZone() {
    await this.page.getByTestId('danger-zone').scrollIntoViewIfNeeded();
    await this.page.getByTestId('danger-zone').waitFor({ state: 'visible' });
  }

  async clickDeleteAccount() {
    await this.page.getByTestId('delete-account-btn').click();
  }

  async clickRenameWorkspace() {
    await this.page.getByTestId('rename-workspace-btn').click();
  }

  async makeUnsavedChange() {
    // Simulate typing in a form field that sets dirty state
    await this.page.getByTestId('workspace-description').fill('unsaved change');
  }
}
