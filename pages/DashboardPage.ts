import { Page } from '@playwright/test';

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async goToSettings() {
    await this.page.getByTestId('nav-settings').click();
    await this.page.waitForURL('**/settings');
  }
}
