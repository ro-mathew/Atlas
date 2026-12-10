import { expect, test } from "bun:test"
import { createLocalVoice } from "./local"
import { voiceDefaults } from "./preferences"
import type { VoiceFailure } from "./failure"

test("native audio startup errors reject the call as audio failures rather than microphone permission denial", async () => {
  const dropped: VoiceFailure["reason"][] = []

  const engine = createLocalVoice(
    {
      available: async () => true,
      start: async () => undefined,
      read: async () => ['{"type":"failed","reason":"audio"}'],
      write: async () => undefined,
      stop: async () => undefined,
    },
    {
      preferences: { ...voiceDefaults, runtime: "/voice/python", localModel: "/voice/model" },
      input() {},
      levels() {},
      dropped: (reason) => {
        if (reason) dropped.push(reason)
      },
    },
  )

  await expect(engine.connect(new AbortController().signal).finally(() => engine.close())).rejects.toMatchObject({
    reason: "audio",
  })
  expect(dropped).toEqual(["audio"])
})
