import { createSignal } from "solid-js"
import type { BuiltinDiagnostic } from "@opencode/plugin/gui/builtin"
import { usePlugin } from "@opencode/plugin/gui"
import { Button } from "@opencode/ui/button"
import { RawMessages } from "./raw-messages"

export default { title: "Plugins/Context/Raw messages", id: "context-raw-messages" }

export const VoiceCalls = {
  render: () => {
    const ctx = usePlugin()

    const answer = {
      id: "call:answer",
      type: "voice.answer",
      time: 2500,
      model: "speech-model",
      data: {
        kind: "answer",
        status: "active",
        text: "The change is ready.",
        author: { provider: "coding-provider", model: "coding-model" },
        profile: { engine: "hosted", model: "speech-model", voice: "voice-a" },
      },
    } satisfies BuiltinDiagnostic

    const [activity, setActivity] = createSignal<readonly BuiltinDiagnostic[]>([
      answer,
      { id: "shared-id", type: "voice.connection", time: 1000, data: { status: "connected" } },
      {
        id: "call:filler",
        type: "voice.filler",
        time: 1500,
        model: "speech-model",
        data: {
          kind: "filler",
          status: "cancelled",
          profile: { engine: "hosted", model: "speech-model", voice: "voice-a" },
        },
      },
    ])

    return (
      <div class="flex flex-col gap-2">
        <div class="text-12-regular text-text-weak">{ctx.t("rawMessages.title")}</div>
        <RawMessages
          messages={[
            { id: "shared-id", type: "user", time: { created: 1000 }, text: "First request." },
            {
              id: "message:answer",
              type: "assistant",
              time: { created: 2000 },
              agent: "build",
              model: { id: "coding-model", providerID: "coding-provider" },
              content: [{ type: "text", text: "The change is ready." }],
              finish: "stop",
            },
          ]}
          activity={activity()}
          time={(value) => String(value)}
          onRendered={() => undefined}
        />
        <Button
          onClick={() =>
            setActivity((entries) =>
              entries.map((entry) =>
                entry.id === answer.id ? { ...answer, data: { ...answer.data, status: "completed" } } : entry,
              ),
            )
          }
        >
          Update playback
        </Button>
      </div>
    )
  },
}
