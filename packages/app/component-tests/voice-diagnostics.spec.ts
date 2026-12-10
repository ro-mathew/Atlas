import { expect, story } from "../../stories/playwright/story"

story(
  "Context interleaves client activity with raw messages and preserves independent live rows",
  async ({ mount }, testInfo) => {
    const root = await mount("context-raw-messages--voice-calls", { globals: { theme: "dark" } })
    await expect(root.getByText("Raw messages", { exact: true })).toBeVisible()
    await expect(root.getByText("Client activity", { exact: true })).toHaveCount(0)
    const rows = root.locator('[data-slot="accordion-trigger"]')

    const order = [
      /user.*shared-id.*1000/,
      /voice.connection.*shared-id.*1000/,
      /voice.filler.*call:filler.*1500/,
      /assistant.*message:answer.*2000/,
      /voice.answer.*call:answer.*2500/,
    ]

    await expect(rows).toHaveText(order)
    const user = root.getByRole("button", { name: /^user/ })
    const connection = root.getByRole("button", { name: /^voice.connection/ })
    await user.click()
    await expect(user).toHaveAttribute("aria-expanded", "true")
    await expect(connection).toHaveAttribute("aria-expanded", "false")
    await expect(root.getByText("First request.", { exact: false }).last()).toBeVisible()
    await root.getByRole("button", { name: /^voice.answer/ }).click()
    await expect(root.getByText("coding-model", { exact: false }).last()).toBeVisible()
    await expect(root.getByText("voice-a", { exact: false }).last()).toBeVisible()
    await root.getByRole("button", { name: "Update playback", exact: true }).click()
    await expect(root.getByText('"completed"', { exact: false }).last()).toBeVisible()
    await expect(rows).toHaveText(order)
    await root.getByRole("button", { name: /^voice.filler/ }).click()
    await expect(root.getByText('"cancelled"', { exact: false }).last()).toBeVisible()
    await user.click()
    await root.getByRole("button", { name: /^voice.answer/ }).click()
    await root.getByRole("button", { name: /^voice.filler/ }).click()
    await root.screenshot({ path: testInfo.outputPath("context-raw-messages.png"), animations: "disabled" })
  },
)
