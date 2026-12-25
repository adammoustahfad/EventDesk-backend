import { expect, test } from '@playwright/test'
import { attacherSurveillanceQualite, connecterEnDemo } from './helpers/auth'

test.describe('Multilingue FR / EN / AR (RTL) et interactions du tableau de bord', () => {
  test('bascule FR → EN → AR (dir="rtl"), localise ARIA/SLA démo, exporte le CSV et ouvre un KPI cliquable', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    // 1. État initial en français (LTR).
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Tableau de bord administrateur' }),
    ).toBeVisible()
    const tableauRecents = page.locator('tbody')
    await expect(tableauRecents.getByText('45 min restantes')).toBeVisible()
    await expect(page.locator('aside[aria-label="Navigation principale"]')).toBeVisible()
    await expect(page.locator('nav[aria-label="Fil d\'Ariane"]')).toBeVisible()

    // 2. Bascule instantanée vers l'anglais (EN / LTR) + vérification ARIA et SLA démo.
    await page.getByRole('button', { name: 'English' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Administrator dashboard' }),
    ).toBeVisible()
    await expect(tableauRecents.getByText('45 min remaining')).toBeVisible()
    await expect(tableauRecents.getByText('Overdue by 25 min')).toBeVisible()
    await expect(page.locator('aside[aria-label="Main navigation"]')).toBeVisible()
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Toggle sidebar' })).toBeVisible()

    // 3. Bascule instantanée vers l'arabe (AR / RTL) + vérification ARIA, SLA démo et absence de débordement.
    await page.getByRole('button', { name: 'العربية' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(
      page.getByRole('heading', { level: 1, name: 'لوحة تحكم مدير النظام' }),
    ).toBeVisible()
    await expect(tableauRecents.getByText('متبقي 45 د')).toBeVisible()
    await expect(tableauRecents.getByText('تأخر بـ 25 د')).toBeVisible()
    await expect(page.locator('aside[aria-label="التنقل الرئيسي"]')).toBeVisible()
    await expect(page.locator('nav[aria-label="مسار التنقل"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'تبديل الشريط الجانبي' })).toBeVisible()

    const debordementRtl = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(debordementRtl, 'Aucun débordement horizontal en mode RTL').toBeLessThanOrEqual(1)

    // 4. Export CSV natif depuis le tableau de bord en mode arabe RTL.
    const promesseTelechargement = page.waitForEvent('download')
    await page.getByRole('button', { name: 'تصدير CSV' }).click()
    const telechargement = await promesseTelechargement
    expect(telechargement.suggestedFilename()).toMatch(
      /^eventdesk-statistiques-30j-\d{4}-\d{2}-\d{2}\.csv$/,
    )
    await expect(page.getByText('تم تصدير إحصائيات لوحة التحكم بصيغة CSV.')).toBeVisible()

    // 5. Retour en français (LTR) + clic sur une carte KPI actionnable vers /tickets?retard=1.
    await page.getByRole('button', { name: 'Français' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Tableau de bord administrateur' }),
    ).toBeVisible()

    await page.locator('[data-kpi="Tickets en retard"]').first().click()
    await expect(page).toHaveURL(/\/tickets\?.*retard=1/)
    await expect(page.getByRole('heading', { level: 1, name: 'Gestion des tickets' })).toBeVisible()

    sonde.verifierAucuneErreur()
  })
})
